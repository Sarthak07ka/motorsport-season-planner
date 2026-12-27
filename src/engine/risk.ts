import type {
  CalculatedRecommendation,
  FinancialEvaluation,
  FinancialRiskItem,
  RiskSeverity,
  ScenarioAssumptions,
  SeasonPlan
} from './types';
import { addDaysIso, daysBetweenIso } from './cashflow';
import { evaluateSeasonPlan } from './ledger';
import { convertMinorToBase, formatMoney, scaleMinorByPct } from './money';

const SEVERITY_ORDER: Record<RiskSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3
};

function withAssumptions(plan: SeasonPlan, patch: Partial<ScenarioAssumptions>): SeasonPlan {
  return {
    ...plan,
    assumptions: {
      ...plan.assumptions,
      ...patch
    }
  };
}

function withEventIncluded(plan: SeasonPlan, eventId: string, included: boolean): SeasonPlan {
  return {
    ...plan,
    events: plan.events.map((evt) => (evt.id === eventId ? { ...evt, included } : evt))
  };
}

function findUncommittedOrLowConfidenceMinor(plan: SeasonPlan): number {
  const activeSponsors = plan.fundingSources.filter(
    (s) => s.type === 'sponsorship' && s.status !== 'defaulted'
  );
  const committedSponsors = activeSponsors.filter(
    (s) => s.isCommitted && s.status !== 'pledged_uncontracted'
  );
  const pool = committedSponsors.length > 0 ? committedSponsors : activeSponsors;
  const primarySponsorId =
    pool.length > 0
      ? pool.reduce((best, cur) =>
          convertMinorToBase(cur.contractedAmountMinor, cur.currency, plan.baseCurrency, plan.fxRatesToBase, 0) >
          convertMinorToBase(best.contractedAmountMinor, best.currency, plan.baseCurrency, plan.fxRatesToBase, 0)
            ? cur
            : best
        ).id
      : null;

  let totalMinor = 0;

  for (const src of plan.fundingSources) {
    if (src.status === 'defaulted') continue;

    const isPrimarySponsor = src.id === primarySponsorId;
    const survivalPct = isPrimarySponsor
      ? Math.max(0, Math.min(100, plan.assumptions.primarySponsorSurvivalPct))
      : 100;
    const prizeMult =
      src.type === 'prize_money' ? Math.max(0, plan.assumptions.prizeMoneyMultiplierPct) : 100;

    const accumulateSlice = (
      totalAmt: number,
      receivedAmt: number,
      confidencePct: number,
      status: string,
      isCommitted: boolean
    ) => {
      const safeTotal = Math.max(0, Math.round(totalAmt));
      const safeRec = Math.min(safeTotal, Math.max(0, Math.round(receivedAmt)));
      let outstanding = Math.max(0, safeTotal - safeRec);
      outstanding = scaleMinorByPct(outstanding, survivalPct);
      outstanding = scaleMinorByPct(outstanding, prizeMult);
      if (outstanding <= 0) return;

      const isUncommitted = !isCommitted || status === 'pledged_uncontracted';
      const isLowConfidence = confidencePct < 90;
      if (isUncommitted || isLowConfidence) {
        totalMinor += convertMinorToBase(
          outstanding,
          src.currency,
          plan.baseCurrency,
          plan.fxRatesToBase,
          plan.assumptions.fxShockPct
        );
      }
    };

    if (src.tranches && src.tranches.length > 0) {
      for (const tr of src.tranches) {
        if (tr.status === 'defaulted') continue;
        accumulateSlice(tr.amountMinor, tr.receivedMinor, tr.confidencePct, tr.status, src.isCommitted);
      }
    } else {
      accumulateSlice(
        src.contractedAmountMinor,
        src.receivedAmountMinor,
        src.confidencePct,
        src.status,
        src.isCommitted
      );
    }
  }

  return totalMinor;
}

export function analyzeFinancialRisks(
  plan: SeasonPlan,
  evaluation: FinancialEvaluation
): { risks: FinancialRiskItem[]; recommendations: CalculatedRecommendation[] } {
  const risks: FinancialRiskItem[] = [];
  const recommendations: CalculatedRecommendation[] = [];
  const currency = evaluation.baseCurrency;

  // 1. CASH_SHORTFALL
  if (evaluation.peakFundingGapMinor > 0 || evaluation.reserveAdjustedMinCashMinor < 0) {
    const isHardShortfall = evaluation.peakFundingGapMinor > 0;
    const reserveBreachMinor = Math.max(0, -evaluation.reserveAdjustedMinCashMinor);
    risks.push({
      id: 'risk-cash-shortfall',
      code: 'CASH_SHORTFALL',
      title: isHardShortfall ? 'Cash Shortfall Forecast' : 'Contingency Reserve Breach',
      severity: isHardShortfall ? 'critical' : 'high',
      metricValue: isHardShortfall
        ? `${formatMoney(evaluation.peakFundingGapMinor, currency)} deficit`
        : `${formatMoney(reserveBreachMinor, currency)} below reserve`,
      thresholdValue: isHardShortfall
        ? `>= ${formatMoney(0, currency)}`
        : `>= ${formatMoney(evaluation.reserveTargetMinor, currency)}`,
      description: isHardShortfall
        ? `Cash balance falls negative on ${evaluation.dateOfFirstShortfall ?? evaluation.minimumCashDate}, reaching a trough of ${formatMoney(evaluation.minimumCashBalanceMinor, currency)} on ${evaluation.minimumCashDate}.`
        : `Cash remains non-negative but drops to ${formatMoney(evaluation.minimumCashBalanceMinor, currency)} on ${evaluation.minimumCashDate}, breaching the ${formatMoney(evaluation.reserveTargetMinor, currency)} reserve target.`,
      affectedDates: evaluation.dateOfFirstShortfall ?? evaluation.minimumCashDate
    });
  }

  // 2. SPONSOR_CONCENTRATION (Largest share + Rhoades 1993 HHI Index)
  const hhi = evaluation.funding.hhiConcentration ?? 0;
  if (evaluation.funding.largestSponsorSharePct > 35 || hhi >= 2500) {
    const share = evaluation.funding.largestSponsorSharePct;
    const severity: RiskSeverity =
      share >= 65 || hhi >= 5000 ? 'critical' : share > 50 || hhi >= 3500 ? 'high' : 'medium';
    risks.push({
      id: 'risk-sponsor-concentration',
      code: 'SPONSOR_CONCENTRATION',
      title: 'Single-Sponsor & Counterparty Concentration (HHI)',
      severity,
      metricValue: `${share.toFixed(1)}% (${evaluation.funding.largestSponsorName}) · HHI ${Math.round(hhi).toLocaleString('en-US')}`,
      thresholdValue: '<= 35.0% share · HHI < 2,500',
      description: `${evaluation.funding.largestSponsorName} accounts for ${share.toFixed(1)}% of expected funding (portfolio Herfindahl-Hirschman Index = ${hhi.toFixed(0)} / 10,000; Rhoades 1993 threshold >= 2,500 indicates high concentration). A delay or withdrawal would materially impair liquidity.`
    });
  }

  // 3. DELAYED_PAYMENTS
  const delayedItems: Array<{ label: string; date: string }> = [];
  for (const src of plan.fundingSources) {
    if (src.status === 'defaulted') continue;
    if (src.tranches && src.tranches.length > 0) {
      for (const tr of src.tranches) {
        if (tr.status === 'delayed') {
          delayedItems.push({ label: `${src.name} (${tr.label})`, date: tr.dueDate });
        }
      }
    } else if (src.status === 'delayed') {
      delayedItems.push({ label: src.name, date: src.expectedDate });
    }
  }

  const lateSponsorEntries =
    evaluation.dateOfFirstShortfall !== null
      ? evaluation.ledger
          .filter(
            (e) =>
              e.direction === 'inflow' &&
              e.categoryOrSourceType === 'sponsorship' &&
              e.certaintyTier !== 'received' &&
              e.date > evaluation.dateOfFirstShortfall!
          )
          .sort((a, b) => a.date.localeCompare(b.date))
      : [];

  if (delayedItems.length > 0 || lateSponsorEntries.length > 0) {
    const lateSponsorMinor = lateSponsorEntries.reduce((s, e) => s + e.amountMinor, 0);
    const affectedDateSet = new Set<string>([
      ...delayedItems.map((d) => d.date),
      ...lateSponsorEntries.map((e) => e.date)
    ]);
    const sortedDates = Array.from(affectedDateSet).sort();
    const affectedDates =
      sortedDates.length === 1
        ? sortedDates[0]
        : `${sortedDates[0]} to ${sortedDates[sortedDates.length - 1]}`;

    const severity: RiskSeverity =
      lateSponsorEntries.length > 0 && evaluation.peakFundingGapMinor > 0
        ? 'critical'
        : delayedItems.length > 0
          ? 'high'
          : 'medium';

    const detailParts: string[] = [];
    if (delayedItems.length > 0) {
      detailParts.push(`${delayedItems.length} funding item(s) flagged delayed`);
    }
    if (lateSponsorEntries.length > 0) {
      detailParts.push(
        `${formatMoney(lateSponsorMinor, currency)} of unpaid sponsorship arrives after the ${evaluation.dateOfFirstShortfall} shortfall`
      );
    }

    risks.push({
      id: 'risk-delayed-payments',
      code: 'DELAYED_PAYMENTS',
      title: 'Delayed or Misaligned Receipts',
      severity,
      metricValue:
        lateSponsorEntries.length > 0
          ? `${formatMoney(lateSponsorMinor, currency)} post-shortfall`
          : `${delayedItems.length} delayed item(s)`,
      thresholdValue: '0 delayed / receipts prior to shortfall',
      description: `${detailParts.join('; ')}. Timing mismatches force the program to bridge cash outflows from opening reserves.`,
      affectedDates
    });
  }

  // 4. BUDGET_OVERRUN
  const overrunCategories = evaluation.categoryBreakdown.filter(
    (c) => c.actualPaidMinor > c.budgetedMinor
  );
  const hasRemainingEvents = plan.events.some(
    (e) => e.included && !e.cancelled && e.startDate >= plan.assumptions.asOfDate
  );
  const highUtilWithRemaining = evaluation.budgetUtilisationPct > 95 && hasRemainingEvents;

  if (overrunCategories.length > 0 || highUtilWithRemaining) {
    const totalOverrunMinor = overrunCategories.reduce(
      (s, c) => s + (c.actualPaidMinor - c.budgetedMinor),
      0
    );
    const overrunRatioExceeded =
      evaluation.totalSeasonBudgetMinor > 0 &&
      totalOverrunMinor > scaleMinorByPct(evaluation.totalSeasonBudgetMinor, 10);

    const severity: RiskSeverity =
      overrunRatioExceeded || overrunCategories.length > 1
        ? 'critical'
        : overrunCategories.length > 0
          ? 'high'
          : 'medium';

    const topCats = overrunCategories
      .slice(0, 3)
      .map((c) => `${c.label} (+${formatMoney(c.actualPaidMinor - c.budgetedMinor, currency)})`)
      .join(', ');

    risks.push({
      id: 'risk-budget-overrun',
      code: 'BUDGET_OVERRUN',
      title: overrunCategories.length > 0 ? 'Category Budget Overrun' : 'High Early Budget Utilisation',
      severity,
      metricValue:
        overrunCategories.length > 0
          ? `${formatMoney(totalOverrunMinor, currency)} over (${overrunCategories.length} cat.)`
          : `${evaluation.budgetUtilisationPct.toFixed(1)}% utilised`,
      thresholdValue: '<= 100% category / <= 95% with events left',
      description:
        overrunCategories.length > 0
          ? `Actual spend exceeds budgeted allowance in ${topCats}.`
          : `Budget utilisation is ${evaluation.budgetUtilisationPct.toFixed(1)}% with active calendar events still remaining.`
    });
  }

  // 5. LOW_CONTINGENCY
  const combinedContingencyMinor =
    evaluation.reserveTargetMinor + evaluation.dedicatedContingencyMinor;
  const requiredContingencyMinor = scaleMinorByPct(evaluation.projectedOpexMinor, 10);
  const isLowContingency =
    evaluation.projectedOpexMinor > 0 && combinedContingencyMinor < requiredContingencyMinor;

  if (isLowContingency) {
    const contingencyPct = Number(
      ((combinedContingencyMinor / evaluation.projectedOpexMinor) * 100).toFixed(1)
    );
    const fivePctOpexMinor = scaleMinorByPct(evaluation.projectedOpexMinor, 5);
    risks.push({
      id: 'risk-low-contingency',
      code: 'LOW_CONTINGENCY',
      title: 'Insufficient Contingency Buffer',
      severity: combinedContingencyMinor < fivePctOpexMinor ? 'high' : 'medium',
      metricValue: `${contingencyPct.toFixed(1)}% of OpEx (${formatMoney(combinedContingencyMinor, currency)})`,
      thresholdValue: `>= 10.0% (${formatMoney(requiredContingencyMinor, currency)})`,
      description: `Combined reserve target and dedicated contingency (${formatMoney(combinedContingencyMinor, currency)}) sits below 10% of projected OpEx (${formatMoney(evaluation.projectedOpexMinor, currency)}).`
    });
  }

  // 6. HIGH_COST_EVENT
  const eventById = new Map(plan.events.map((e) => [e.id, e]));
  const activeEventCosts = evaluation.eventCostSummary.filter(
    (e) => e.included && !e.cancelled && e.costMinor > 0
  );
  const activeRaceWeekends = activeEventCosts.filter(
    (e) => eventById.get(e.eventId)?.eventType === 'race_weekend'
  );
  const avgRaceCostMinor =
    activeRaceWeekends.length > 0
      ? Math.round(
          activeRaceWeekends.reduce((s, e) => s + e.costMinor, 0) / activeRaceWeekends.length
        )
      : 0;
  const avgThresholdMinor = scaleMinorByPct(avgRaceCostMinor, 135);
  const budgetShareThresholdMinor = scaleMinorByPct(evaluation.totalSeasonBudgetMinor, 20);

  const flaggedEvents = activeEventCosts.filter(
    (e) =>
      (avgRaceCostMinor > 0 && e.costMinor > avgThresholdMinor) ||
      (evaluation.totalSeasonBudgetMinor > 0 && e.costMinor > budgetShareThresholdMinor)
  );

  if (flaggedEvents.length > 0) {
    const worst = [...flaggedEvents].sort((a, b) => b.costMinor - a.costMinor)[0];
    const ratio = avgRaceCostMinor > 0 ? worst.costMinor / avgRaceCostMinor : 0;
    const budgetSharePct =
      evaluation.totalSeasonBudgetMinor > 0
        ? Number(((worst.costMinor / evaluation.totalSeasonBudgetMinor) * 100).toFixed(1))
        : 0;
    const severity: RiskSeverity = ratio > 1.6 || budgetSharePct > 30 ? 'high' : 'medium';

    risks.push({
      id: 'risk-high-cost-event',
      code: 'HIGH_COST_EVENT',
      title: 'Outsized Single-Event Cost',
      severity,
      metricValue: `${worst.name}: ${formatMoney(worst.costMinor, currency)}`,
      thresholdValue:
        avgRaceCostMinor > 0
          ? `<= 1.35x avg race (${formatMoney(avgThresholdMinor, currency)}) / <= 20% budget`
          : '<= 20.0% of budget',
      description: `${flaggedEvents.length} active event(s) exceed cost concentration limits. ${worst.name} represents ${budgetSharePct.toFixed(1)}% of total season spend${ratio > 0 ? ` (${ratio.toFixed(2)}x average race weekend)` : ''}.`,
      affectedDates: worst.date
    });
  }

  // 7. CONCENTRATED_OBLIGATIONS
  if (evaluation.totalSeasonBudgetMinor > 0) {
    const outflows = evaluation.ledger.filter((e) => e.direction === 'outflow');
    let peakWindowMinor = 0;
    let peakStartDate = '';
    let peakEndDate = '';
    let peakCount = 0;

    let right = 0;
    let runningSum = 0;
    for (let left = 0; left < outflows.length; left++) {
      const startDate = outflows[left].date;
      if (left > 0) {
        runningSum -= outflows[left - 1].amountMinor;
        if (outflows[left - 1].date === startDate) {
          continue;
        }
      }
      const windowEnd = addDaysIso(startDate, 13);
      while (right < outflows.length && outflows[right].date <= windowEnd) {
        runningSum += outflows[right].amountMinor;
        right += 1;
      }
      if (runningSum > peakWindowMinor) {
        peakWindowMinor = runningSum;
        peakStartDate = startDate;
        peakEndDate = windowEnd;
        peakCount = right - left;
      }
    }

    const concentrationThresholdMinor = scaleMinorByPct(evaluation.totalSeasonBudgetMinor, 25);
    if (peakWindowMinor > concentrationThresholdMinor) {
      const sharePct = Number(
        ((peakWindowMinor / evaluation.totalSeasonBudgetMinor) * 100).toFixed(1)
      );
      risks.push({
        id: 'risk-concentrated-obligations',
        code: 'CONCENTRATED_OBLIGATIONS',
        title: 'Concentrated 14-Day Outflow Spike',
        severity: sharePct > 35 ? 'high' : 'medium',
        metricValue: `${sharePct.toFixed(1)}% (${formatMoney(peakWindowMinor, currency)})`,
        thresholdValue: '<= 25.0% in any 14-day window',
        description: `${peakCount} outflow entries totaling ${formatMoney(peakWindowMinor, currency)} fall between ${peakStartDate} and ${peakEndDate}, creating short-term liquidity compression.`,
        affectedDates: `${peakStartDate} to ${peakEndDate}`
      });
    }
  }

  // 8. FX_EXPOSURE
  if (evaluation.foreignCurrencyExposurePct > 10) {
    risks.push({
      id: 'risk-fx-exposure',
      code: 'FX_EXPOSURE',
      title: 'Foreign Currency Exposure',
      severity: evaluation.foreignCurrencyExposurePct > 30 ? 'high' : 'medium',
      metricValue: `${evaluation.foreignCurrencyExposurePct.toFixed(1)}% non-${currency}`,
      thresholdValue: '<= 10.0%',
      description: `${evaluation.foreignCurrencyExposurePct.toFixed(1)}% of gross season cash volume is denominated outside ${currency}. Unhedged FX swings directly shift budget cost and receipts.`
    });
  }

  // 9. FUNDING_UNCERTAINTY
  const uncommittedOrLowConfMinor = findUncommittedOrLowConfidenceMinor(plan);
  const uncertaintyThresholdMinor = scaleMinorByPct(evaluation.totalSeasonBudgetMinor, 15);
  const hasSpeculative = evaluation.funding.speculativeUncontractedMinor > 0;
  const exceedsUncertaintyCap =
    evaluation.totalSeasonBudgetMinor > 0 && uncommittedOrLowConfMinor > uncertaintyThresholdMinor;

  if (hasSpeculative || exceedsUncertaintyCap) {
    const sharePct =
      evaluation.totalSeasonBudgetMinor > 0
        ? Number(((uncommittedOrLowConfMinor / evaluation.totalSeasonBudgetMinor) * 100).toFixed(1))
        : 0;
    const highSpec =
      evaluation.totalSeasonBudgetMinor > 0 &&
      evaluation.funding.speculativeUncontractedMinor >
        scaleMinorByPct(evaluation.totalSeasonBudgetMinor, 20);
    risks.push({
      id: 'risk-funding-uncertainty',
      code: 'FUNDING_UNCERTAINTY',
      title: 'Uncommitted or Low-Confidence Funding',
      severity: sharePct > 30 || highSpec ? 'high' : 'medium',
      metricValue: hasSpeculative
        ? `${formatMoney(evaluation.funding.speculativeUncontractedMinor, currency)} speculative`
        : `${sharePct.toFixed(1)}% (<90% conf. / uncommitted)`,
      thresholdValue: '0 speculative / <= 15.0% low-confidence',
      description: `${formatMoney(uncommittedOrLowConfMinor, currency)} of unpaid funding is uncommitted or below 90% confidence (${formatMoney(evaluation.funding.speculativeUncontractedMinor, currency)} uncontracted speculative).`
    });
  }

  risks.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  // --- Model-Calculated Counterfactual Recommendations ---
  const hasShortfall = evaluation.peakFundingGapMinor > 0;

  // Recommendation 1: Accelerate sponsorship receipts when shortfall exists & unpaid sponsorship lands after shortfall
  if (hasShortfall && lateSponsorEntries.length > 0 && evaluation.dateOfFirstShortfall !== null) {
    const accelDeltas = new Set<number>([-15, -30, -35, -45, -60]);
    for (const entry of lateSponsorEntries) {
      const gapDays = daysBetweenIso(evaluation.dateOfFirstShortfall, entry.date);
      if (gapDays > 0) {
        accelDeltas.add(-(gapDays + 3));
      }
    }

    const candidates = Array.from(accelDeltas)
      .filter((d) => d < 0)
      .sort((a, b) => b - a) // smallest acceleration magnitude first (e.g. -15 before -30)
      .map((delta) => {
        const targetDelayDays = plan.assumptions.sponsorDelayDays + delta;
        const candPlan = withAssumptions(plan, { sponsorDelayDays: targetDelayDays });
        const candEval = evaluateSeasonPlan(candPlan);
        return {
          accelDays: -delta,
          targetDelayDays,
          eval: candEval,
          deltaMinCashMinor: candEval.minimumCashBalanceMinor - evaluation.minimumCashBalanceMinor
        };
      });

    const eliminating = candidates.find((c) => c.eval.peakFundingGapMinor === 0);
    const chosen =
      eliminating ??
      candidates.reduce((best, cur) =>
        cur.deltaMinCashMinor > best.deltaMinCashMinor ? cur : best
      );

    if (chosen && chosen.deltaMinCashMinor > 0) {
      const deltaEnd = chosen.eval.projectedSeasonEndCashMinor - evaluation.projectedSeasonEndCashMinor;
      const deltaProfit = chosen.eval.operatingProfitMinor - evaluation.operatingProfitMinor;
      const eliminates = chosen.eval.peakFundingGapMinor === 0;
      recommendations.push({
        id: 'rec-accelerate-sponsorship',
        riskCode: 'DELAYED_PAYMENTS',
        title: `Accelerate sponsorship receipts by ${chosen.accelDays} days`,
        rationale: `Unpaid sponsorship arrives after the ${evaluation.dateOfFirstShortfall} shortfall date. Re-evaluating with sponsorDelayDays set to ${chosen.targetDelayDays} (from ${plan.assumptions.sponsorDelayDays}) aligns cash inflows ahead of obligations.`,
        impactSummary: eliminates
          ? `Eliminates the ${formatMoney(evaluation.peakFundingGapMinor, currency)} shortfall. Min cash improves by ${formatMoney(chosen.deltaMinCashMinor, currency, { showSign: true })} to ${formatMoney(chosen.eval.minimumCashBalanceMinor, currency)}.`
          : `Reduces shortfall by ${formatMoney(chosen.deltaMinCashMinor, currency)}; remaining gap ${formatMoney(chosen.eval.peakFundingGapMinor, currency)}.`,
        deltaMinCashMinor: chosen.deltaMinCashMinor,
        deltaSeasonEndCashMinor: deltaEnd,
        deltaOperatingProfitMinor: deltaProfit,
        eliminatesShortfall: eliminates,
        patchAssumptions: { sponsorDelayDays: chosen.targetDelayDays }
      });
    }
  }

  // Recommendation 2: Inject bridge / contingency capital = peakFundingGapMinor + 10% buffer
  if (hasShortfall) {
    const bufferMinor = scaleMinorByPct(evaluation.peakFundingGapMinor, 10);
    const injectionMinor = evaluation.peakFundingGapMinor + bufferMinor;
    const newOpeningCashMinor = plan.assumptions.openingCashMinor + injectionMinor;
    const candEval = evaluateSeasonPlan(
      withAssumptions(plan, { openingCashMinor: newOpeningCashMinor })
    );
    const deltaMin = candEval.minimumCashBalanceMinor - evaluation.minimumCashBalanceMinor;
    const deltaEnd = candEval.projectedSeasonEndCashMinor - evaluation.projectedSeasonEndCashMinor;
    const deltaProfit = candEval.operatingProfitMinor - evaluation.operatingProfitMinor;
    const eliminates = candEval.peakFundingGapMinor === 0;

    recommendations.push({
      id: 'rec-bridge-capital',
      riskCode: 'CASH_SHORTFALL',
      title: `Inject ${formatMoney(injectionMinor, currency)} bridge capital`,
      rationale: `Adds the ${formatMoney(evaluation.peakFundingGapMinor, currency)} peak funding gap plus a 10% buffer (${formatMoney(bufferMinor, currency)}) to opening cash to protect liquidity across the season trough.`,
      impactSummary: eliminates
        ? `Eliminates shortfall. Min cash moves from ${formatMoney(evaluation.minimumCashBalanceMinor, currency)} to ${formatMoney(candEval.minimumCashBalanceMinor, currency)} (${formatMoney(deltaMin, currency, { showSign: true })}).`
        : `Improves min cash by ${formatMoney(deltaMin, currency, { showSign: true })}.`,
      deltaMinCashMinor: deltaMin,
      deltaSeasonEndCashMinor: deltaEnd,
      deltaOperatingProfitMinor: deltaProfit,
      eliminatesShortfall: eliminates,
      patchAssumptions: { openingCashMinor: newOpeningCashMinor }
    });
  }

  // Recommendation 3: Skip highest-cost optional test session or final optional round
  const activeEvents = evaluation.eventCostSummary.filter((e) => e.included && !e.cancelled);
  if (hasShortfall && activeEvents.length > 1) {
    const optionalTests = activeEvents
      .filter((e) => {
        const type = eventById.get(e.eventId)?.eventType;
        return type === 'private_test' || type === 'official_test';
      })
      .sort((a, b) => b.costMinor - a.costMinor);

    const finalRound = [...activeEvents].sort((a, b) => b.date.localeCompare(a.date))[0];
    const target = optionalTests.length > 0 && optionalTests[0].costMinor > 0 ? optionalTests[0] : finalRound;

    if (target) {
      const candEval = evaluateSeasonPlan(withEventIncluded(plan, target.eventId, false));
      const deltaMin = candEval.minimumCashBalanceMinor - evaluation.minimumCashBalanceMinor;
      const deltaEnd = candEval.projectedSeasonEndCashMinor - evaluation.projectedSeasonEndCashMinor;
      const deltaProfit = candEval.operatingProfitMinor - evaluation.operatingProfitMinor;
      const savingsMinor = Math.max(
        0,
        evaluation.totalSeasonBudgetMinor - candEval.totalSeasonBudgetMinor
      );
      const eliminates = candEval.peakFundingGapMinor === 0;
      const isTest =
        eventById.get(target.eventId)?.eventType === 'private_test' ||
        eventById.get(target.eventId)?.eventType === 'official_test';

      if (savingsMinor > 0 && deltaMin > 0) {
        recommendations.push({
          id: `rec-skip-${target.eventId}`,
          riskCode: 'CASH_SHORTFALL',
          title: `Skip ${isTest ? 'optional test' : 'final round'}: ${target.name}`,
          rationale: `Evaluates toggling "${target.name}" (${target.date}) off the calendar to cut event-driven expenses and preserve working capital.`,
          impactSummary: `Saves ${formatMoney(savingsMinor, currency)} in total spend; min cash ${formatMoney(deltaMin, currency, { showSign: true })}, season-end ${formatMoney(deltaEnd, currency, { showSign: true })}${eliminates ? ' (eliminates shortfall).' : '.'}`,
          deltaMinCashMinor: deltaMin,
          deltaSeasonEndCashMinor: deltaEnd,
          deltaOperatingProfitMinor: deltaProfit,
          eliminatesShortfall: eliminates,
          patchEventToggleId: target.eventId
        });
      }
    }
  }

  // Recommendation 4a: Hedge FX exposure when > 10%
  if (evaluation.foreignCurrencyExposurePct > 10) {
    const activeShock = plan.assumptions.fxShockPct;
    if (activeShock > 0) {
      const hedgedEval = evaluateSeasonPlan(withAssumptions(plan, { fxShockPct: 0 }));
      const deltaMin = hedgedEval.minimumCashBalanceMinor - evaluation.minimumCashBalanceMinor;
      const deltaEnd =
        hedgedEval.projectedSeasonEndCashMinor - evaluation.projectedSeasonEndCashMinor;
      const deltaProfit = hedgedEval.operatingProfitMinor - evaluation.operatingProfitMinor;
      const eliminates = hasShortfall && hedgedEval.peakFundingGapMinor === 0;

      if (deltaMin > 0) {
        recommendations.push({
          id: 'rec-hedge-fx',
          riskCode: 'FX_EXPOSURE',
          title: `Hedge FX exposure (neutralize +${activeShock}% adverse shock)`,
          rationale: `Foreign-currency cash volume is ${evaluation.foreignCurrencyExposurePct.toFixed(1)}% of total season flow. Locking forward rates neutralizes the active +${activeShock}% adverse FX shock assumption.`,
          impactSummary: `Min cash ${formatMoney(deltaMin, currency, { showSign: true })}, season-end cash ${formatMoney(deltaEnd, currency, { showSign: true })}, operating profit ${formatMoney(deltaProfit, currency, { showSign: true })}.`,
          deltaMinCashMinor: deltaMin,
          deltaSeasonEndCashMinor: deltaEnd,
          deltaOperatingProfitMinor: deltaProfit,
          eliminatesShortfall: eliminates,
          patchAssumptions: { fxShockPct: 0 }
        });
      }
    }
  }

  // Recommendation 4b: Raise contingency reserve target to 10% of OpEx
  if (isLowContingency) {
    const targetReserveMinor = Math.max(
      plan.assumptions.contingencyReserveTargetMinor,
      Math.max(0, requiredContingencyMinor - evaluation.dedicatedContingencyMinor)
    );
    const candEval = evaluateSeasonPlan(
      withAssumptions(plan, { contingencyReserveTargetMinor: targetReserveMinor })
    );
    const reserveDeltaMinor = targetReserveMinor - evaluation.reserveTargetMinor;

    recommendations.push({
      id: 'rec-raise-contingency',
      riskCode: 'LOW_CONTINGENCY',
      title: `Raise contingency reserve target to ${formatMoney(targetReserveMinor, currency)}`,
      rationale: `Brings combined reserve target plus dedicated contingency (${formatMoney(targetReserveMinor + evaluation.dedicatedContingencyMinor, currency)}) to 10% of projected OpEx (${formatMoney(evaluation.projectedOpexMinor, currency)}).`,
      impactSummary: `Increases reserve policy by ${formatMoney(reserveDeltaMinor, currency)}. Reserve-adjusted minimum cash becomes ${formatMoney(candEval.reserveAdjustedMinCashMinor, currency)}; additional capital required: ${formatMoney(candEval.additionalCapitalRequiredMinor, currency)}.`,
      deltaMinCashMinor: candEval.minimumCashBalanceMinor - evaluation.minimumCashBalanceMinor,
      deltaSeasonEndCashMinor:
        candEval.projectedSeasonEndCashMinor - evaluation.projectedSeasonEndCashMinor,
      deltaOperatingProfitMinor: candEval.operatingProfitMinor - evaluation.operatingProfitMinor,
      eliminatesShortfall: hasShortfall && candEval.peakFundingGapMinor === 0,
      patchAssumptions: { contingencyReserveTargetMinor: targetReserveMinor }
    });
  }

  return { risks, recommendations };
}
