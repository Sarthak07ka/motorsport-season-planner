import type {
  CategoryBreakdownItem,
  FinancialEvaluation,
  FundingSummary,
  SeasonPlan
} from './types';
import {
  aggregateEventCashFlow,
  aggregateMonthlyCashFlow,
  aggregateWeeklyCashFlow,
  buildRunningLedger,
  daysBetweenIso,
  findPrimarySponsorId
} from './cashflow';
import { convertMinorToBase, EXPENSE_CATEGORY_LABELS, scaleMinorByPct } from './money';
import { isValidIsoDate, validateSeasonPlan } from './validation';

export function computeHhi(shares: number[]): number {
  const positive = shares.filter((s) => Number.isFinite(s) && s > 0);
  const total = positive.reduce((a, b) => a + b, 0);
  if (total <= 0) return 0;
  return Number(
    positive.reduce((acc, s) => acc + Math.pow((s / total) * 100, 2), 0).toFixed(1)
  );
}

export function computeFundingSummary(plan: SeasonPlan): FundingSummary {
  const primarySponsorId = findPrimarySponsorId(
    plan.fundingSources,
    plan.baseCurrency,
    plan.fxRatesToBase
  );

  let receivedMinor = 0;
  let contractedCommittedMinor = 0;
  let expectedRiskAdjustedMinor = 0;
  let totalProjectedUnadjustedMinor = 0;
  let outstandingContractedMinor = 0;
  let speculativeUncontractedMinor = 0;
  let largestSponsorAmount = 0;
  let largestSponsorName = 'None';
  const expectedBySource: number[] = [];

  for (const src of plan.fundingSources) {
    const isSourceDefaulted = src.status === 'defaulted';
    const isPrimarySponsor = src.id === primarySponsorId;
    const survivalPct = isPrimarySponsor
      ? Math.max(0, Math.min(100, plan.assumptions.primarySponsorSurvivalPct))
      : 100;
    const prizeMult = src.type === 'prize_money' ? Math.max(0, plan.assumptions.prizeMoneyMultiplierPct) : 100;

    let srcReceived = 0;
    let srcContracted = 0;
    let srcCommittedOutstanding = 0;
    let srcExpected = 0;
    let srcUnadjusted = 0;
    let srcSpeculative = 0;

    const processSlice = (
      totalAmt: number,
      recAmt: number,
      confPct: number,
      isCommittedSlice: boolean,
      isDefaultedSlice: boolean
    ) => {
      const safeTotal = Math.max(0, Math.round(totalAmt));
      const safeRec = Math.min(Math.max(0, Math.round(recAmt)), safeTotal);
      let safeOut = isDefaultedSlice ? 0 : Math.max(0, safeTotal - safeRec);
      safeOut = scaleMinorByPct(safeOut, survivalPct);
      safeOut = scaleMinorByPct(safeOut, prizeMult);

      const recBase = convertMinorToBase(
        safeRec,
        src.currency,
        plan.baseCurrency,
        plan.fxRatesToBase,
        plan.assumptions.fxShockPct
      );
      const outBase = convertMinorToBase(
        safeOut,
        src.currency,
        plan.baseCurrency,
        plan.fxRatesToBase,
        plan.assumptions.fxShockPct
      );
      const rawFaceBase = convertMinorToBase(
        isDefaultedSlice ? safeRec : safeTotal,
        src.currency,
        plan.baseCurrency,
        plan.fxRatesToBase,
        0
      );
      const weightedOutBase = scaleMinorByPct(outBase, Math.max(0, Math.min(100, confPct)));

      srcReceived += recBase;
      srcUnadjusted += rawFaceBase;
      srcExpected += recBase + weightedOutBase;

      if (isCommittedSlice) {
        srcContracted += recBase + outBase;
        srcCommittedOutstanding += outBase;
      } else {
        srcSpeculative += outBase;
      }
    };

    if (src.tranches && src.tranches.length > 0) {
      for (const tr of src.tranches) {
        const committedSlice = src.isCommitted && tr.status !== 'pledged_uncontracted';
        processSlice(
          tr.amountMinor,
          tr.receivedMinor,
          tr.confidencePct,
          committedSlice,
          isSourceDefaulted || tr.status === 'defaulted'
        );
      }
    } else {
      const committedSlice = src.isCommitted && src.status !== 'pledged_uncontracted';
      processSlice(
        src.contractedAmountMinor,
        src.receivedAmountMinor,
        src.confidencePct,
        committedSlice,
        isSourceDefaulted
      );
    }

    receivedMinor += srcReceived;
    contractedCommittedMinor += srcContracted;
    outstandingContractedMinor += srcCommittedOutstanding;
    expectedRiskAdjustedMinor += srcExpected;
    totalProjectedUnadjustedMinor += srcUnadjusted;
    speculativeUncontractedMinor += srcSpeculative;
    if (srcExpected > 0) expectedBySource.push(srcExpected);

    if (src.type === 'sponsorship' && srcExpected > largestSponsorAmount) {
      largestSponsorAmount = srcExpected;
      largestSponsorName = src.name;
    }
  }

  const largestSponsorSharePct =
    expectedRiskAdjustedMinor > 0
      ? Number(((largestSponsorAmount / expectedRiskAdjustedMinor) * 100).toFixed(1))
      : 0;
  const hhiConcentration = computeHhi(expectedBySource);

  return {
    receivedMinor,
    contractedCommittedMinor,
    expectedRiskAdjustedMinor,
    totalProjectedUnadjustedMinor,
    outstandingContractedMinor,
    speculativeUncontractedMinor,
    largestSponsorSharePct,
    largestSponsorName,
    hhiConcentration
  };
}

export function evaluateSeasonPlan(plan: SeasonPlan): FinancialEvaluation {
  const validationIssues = validateSeasonPlan(plan);
  const funding = computeFundingSummary(plan);
  const cashResult = buildRunningLedger(plan);

  const outflows = cashResult.ledger.filter((e) => e.direction === 'outflow');
  const inflows = cashResult.ledger.filter((e) => e.direction === 'inflow');

  const totalCashPaymentsMinor = outflows.reduce((s, e) => s + e.amountMinor, 0);
  const totalCashReceiptsMinor = inflows.reduce((s, e) => s + e.amountMinor, 0);

  let projectedOpexMinor = 0;
  let projectedCapexMinor = 0;
  let dedicatedContingencyMinor = 0;

  const catMap = new Map<
    string,
    { label: string; budgetedMinor: number; opexMinor: number; capexMinor: number; actualPaidMinor: number }
  >();

  for (const exp of plan.expenses) {
    const key =
      exp.category === 'custom' && exp.customCategoryName
        ? `custom:${exp.customCategoryName}`
        : exp.category;
    const label =
      exp.category === 'custom' && exp.customCategoryName
        ? exp.customCategoryName
        : EXPENSE_CATEGORY_LABELS[exp.category] ?? exp.category;

    if (!catMap.has(key)) {
      catMap.set(key, { label, budgetedMinor: 0, opexMinor: 0, capexMinor: 0, actualPaidMinor: 0 });
    }
    const row = catMap.get(key)!;
    const actualBase = convertMinorToBase(
      Math.max(0, Math.round(exp.actualPaidMinor ?? 0)),
      exp.currency,
      plan.baseCurrency,
      plan.fxRatesToBase,
      0
    );
    row.actualPaidMinor += actualBase;
  }

  // Reconcile category budgeted amounts from expanded outflows so event changes & sliders reflect live
  for (const out of outflows) {
    const sourceExp = plan.expenses.find((e) => e.id === out.sourceItemId);
    const key =
      sourceExp?.category === 'custom' && sourceExp.customCategoryName
        ? `custom:${sourceExp.customCategoryName}`
        : out.categoryOrSourceType;
    const label =
      sourceExp?.category === 'custom' && sourceExp.customCategoryName
        ? sourceExp.customCategoryName
        : (EXPENSE_CATEGORY_LABELS as Record<string, string>)[out.categoryOrSourceType] ??
          out.categoryOrSourceType;

    if (!catMap.has(key)) {
      catMap.set(key, { label, budgetedMinor: 0, opexMinor: 0, capexMinor: 0, actualPaidMinor: 0 });
    }
    const row = catMap.get(key)!;
    row.budgetedMinor += out.amountMinor;
    if (out.accountingClass === 'capex') {
      row.capexMinor += out.amountMinor;
      projectedCapexMinor += out.amountMinor;
    } else {
      row.opexMinor += out.amountMinor;
      projectedOpexMinor += out.amountMinor;
    }

    if (sourceExp?.isDedicatedContingency || sourceExp?.category === 'contingency_reserves') {
      dedicatedContingencyMinor += out.amountMinor;
    }
  }

  const totalSeasonBudgetMinor = totalCashPaymentsMinor;
  const actualPaidToDateMinor = plan.expenses.reduce(
    (s, e) =>
      s +
      convertMinorToBase(
        Math.max(0, Math.round(e.actualPaidMinor ?? 0)),
        e.currency,
        plan.baseCurrency,
        plan.fxRatesToBase,
        0
      ),
    0
  );

  const budgetUtilisationPct =
    totalSeasonBudgetMinor > 0
      ? Number(((actualPaidToDateMinor / totalSeasonBudgetMinor) * 100).toFixed(1))
      : 0;

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(catMap.entries())
    .map(([category, v]) => ({
      category,
      label: v.label,
      budgetedMinor: v.budgetedMinor,
      actualPaidMinor: v.actualPaidMinor,
      opexMinor: v.opexMinor,
      capexMinor: v.capexMinor,
      sharePct:
        totalSeasonBudgetMinor > 0
          ? Number(((v.budgetedMinor / totalSeasonBudgetMinor) * 100).toFixed(1))
          : 0
    }))
    .filter((c) => c.budgetedMinor > 0 || c.actualPaidMinor > 0)
    .sort((a, b) => b.budgetedMinor - a.budgetedMinor);

  // Exclude emergency working-capital bridge injections from seasonal Operating Profit
  // so liquidity injections resolve deficits without distorting P&L earnings.
  const bridgeFinancingMinor = inflows
    .filter((i) => i.sourceItemId.startsWith('fund-decision-contingency-injection'))
    .reduce((s, i) => s + i.amountMinor, 0);
  const recognizedOperatingRevenueMinor = totalCashReceiptsMinor - bridgeFinancingMinor;
  const operatingProfitMinor = recognizedOperatingRevenueMinor - projectedOpexMinor;

  const reserveTargetMinor = Math.max(0, Math.round(plan.assumptions.contingencyReserveTargetMinor));
  const peakFundingGapMinor = Math.max(0, -cashResult.minimumCashBalanceMinor);
  const reserveAdjustedMinCashMinor = cashResult.minimumCashBalanceMinor - reserveTargetMinor;
  const additionalCapitalRequiredMinor = Math.max(
    0,
    reserveTargetMinor - cashResult.minimumCashBalanceMinor
  );

  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const financialRunwayDays =
    cashResult.dateOfFirstShortfall !== null
      ? Math.max(0, daysBetweenIso(asOf, cashResult.dateOfFirstShortfall))
      : null;

  const upcomingObligations = outflows
    .filter((o) => o.date >= asOf)
    .slice(0, 12);

  const eventCostSummary = [...plan.events]
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((evt) => {
      const costMinor = outflows
        .filter((o) => o.eventId === evt.id)
        .reduce((s, o) => s + o.amountMinor, 0);
      return {
        eventId: evt.id,
        name: evt.name,
        date: evt.startDate,
        included: evt.included,
        cancelled: evt.cancelled,
        costMinor
      };
    });

  const fxVolume = [...inflows, ...outflows]
    .filter((t) => t.originalCurrency !== plan.baseCurrency)
    .reduce((s, t) => s + t.amountMinor, 0);
  const totalVolume = totalCashReceiptsMinor + totalCashPaymentsMinor;
  const foreignCurrencyExposurePct =
    totalVolume > 0 ? Number(((fxVolume / totalVolume) * 100).toFixed(1)) : 0;

  return {
    planId: plan.id,
    baseCurrency: plan.baseCurrency,
    validationIssues,
    totalSeasonBudgetMinor,
    projectedOpexMinor,
    projectedCapexMinor,
    dedicatedContingencyMinor,
    actualPaidToDateMinor,
    budgetUtilisationPct,
    recognizedOperatingRevenueMinor,
    operatingProfitMinor,
    funding,
    openingCashMinor: Math.round(plan.assumptions.openingCashMinor),
    totalCashReceiptsMinor,
    totalCashPaymentsMinor,
    projectedSeasonEndCashMinor: cashResult.closingCashMinor,
    minimumCashBalanceMinor: cashResult.minimumCashBalanceMinor,
    minimumCashDate: cashResult.minimumCashDate,
    dateOfFirstShortfall: cashResult.dateOfFirstShortfall,
    peakFundingGapMinor,
    reserveTargetMinor,
    reserveAdjustedMinCashMinor,
    additionalCapitalRequiredMinor,
    financialRunwayDays,
    solventFullSeason: cashResult.dateOfFirstShortfall === null,
    ledger: cashResult.ledger,
    weeklyCashFlow: aggregateWeeklyCashFlow(plan, cashResult.ledger),
    monthlyCashFlow: aggregateMonthlyCashFlow(plan, cashResult.ledger),
    eventCashFlow: aggregateEventCashFlow(plan, cashResult.ledger),
    categoryBreakdown,
    upcomingObligations,
    eventCostSummary,
    foreignCurrencyExposurePct
  };
}
