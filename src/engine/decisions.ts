import type {
  CalendarEvent,
  ExpenseItem,
  FinancialEvaluation,
  FundingSource,
  OperationalDecisionConfig,
  SeasonPlan
} from './types';
import { addDaysIso } from './cashflow';
import { evaluateSeasonPlan } from './ledger';
import { isValidIsoDate } from './validation';

export interface OperationalDecisionPreview {
  before: FinancialEvaluation;
  after: FinancialEvaluation;
  modifiedPlan: SeasonPlan;
  deltaTotalCostMinor: number;
  deltaOperatingProfitMinor: number;
  deltaMinCashMinor: number;
  deltaEndCashMinor: number;
  deltaPeakGapMinor: number;
}

function clonePlan(plan: SeasonPlan): SeasonPlan {
  return {
    ...plan,
    fxRatesToBase: { ...plan.fxRatesToBase },
    assumptions: { ...plan.assumptions },
    events: plan.events.map((evt) => ({ ...evt })),
    expenses: plan.expenses.map((exp) => ({ ...exp })),
    fundingSources: plan.fundingSources.map((src) => ({
      ...src,
      ...(src.tranches ? { tranches: src.tranches.map((tr) => ({ ...tr })) } : {})
    })),
    customCategories: [...plan.customCategories]
  };
}

function safeAsOf(plan: SeasonPlan): string {
  return isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
}

function resolveDate(value: string | undefined, fallback: string): string {
  return isValidIsoDate(value) ? value : fallback;
}

function midSeasonDate(plan: SeasonPlan): string {
  const active = plan.events
    .filter((evt) => evt.included)
    .slice()
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        a.roundNumber - b.roundNumber ||
        a.id.localeCompare(b.id)
    );
  if (active.length > 0) {
    const mid = active[Math.floor(active.length / 2)];
    if (isValidIsoDate(mid.startDate)) return mid.startDate;
  }
  return addDaysIso(safeAsOf(plan), 140);
}

function uniqueId(existing: Set<string>, base: string): string {
  if (!existing.has(base)) return base;
  let suffix = 2;
  while (existing.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Neutral default decision configuration:
 * - no extra race, no skipped event, no extra engineer
 * - 0% tyre/transport deltas, 0 extra test days, 0 sponsor timing shift, 0 contingency injection
 * - sensible non-binding defaults for dates and cost estimates so the UI sliders start at neutral.
 */
export function buildDefaultDecisionConfig(plan: SeasonPlan): OperationalDecisionConfig {
  const baseline = evaluateSeasonPlan(plan);
  const raceWeekendIds = new Set(
    plan.events.filter((evt) => evt.eventType === 'race_weekend').map((evt) => evt.id)
  );
  const activeRaceCosts = baseline.eventCostSummary
    .filter(
      (row) => row.included && !row.cancelled && raceWeekendIds.has(row.eventId) && row.costMinor > 0
    )
    .map((row) => row.costMinor);

  const averageRaceCostMinor =
    activeRaceCosts.length > 0
      ? Math.round(activeRaceCosts.reduce((sum, cost) => sum + cost, 0) / activeRaceCosts.length)
      : Math.max(0, Math.round(baseline.totalSeasonBudgetMinor * 0.1));

  const engineerPerEventCostMinor = Math.max(0, Math.round(averageRaceCostMinor * 0.15));
  const midDate = midSeasonDate(plan);

  return {
    addExtraRace: false,
    // Defaults to 0 incremental surcharge because the new race_weekend already triggers all
    // existing event_specific race expenses (entry, tyres, fuel, travel, crew).
    extraRaceCostMinor: 0,
    extraRaceDate: addDaysIso(midDate, 7),
    skipEventId: null,
    hireExtraEngineer: false,
    engineerPerEventCostMinor,
    tyreSupplierDeltaPct: 0,
    extraTestingDays: 0,
    sponsorTimingShiftDays: 0,
    contingencyInjectionMinor: 0,
    contingencyInjectionDate: midDate,
    transportAccommDeltaPct: 0
  };
}

/**
 * Apply a pre-commit operational decision bundle to a cloned SeasonPlan.
 * Never mutates the input plan.
 */
export function applyOperationalDecision(
  plan: SeasonPlan,
  decision: OperationalDecisionConfig
): SeasonPlan {
  const next = clonePlan(plan);
  const asOf = safeAsOf(next);

  // 1) Skip (exclude) a selected calendar event.
  if (decision.skipEventId) {
    const skipId = decision.skipEventId;
    next.events = next.events.map((evt) =>
      evt.id === skipId ? { ...evt, included: false } : evt
    );
  }

  // 2) Add an extra race weekend with its direct incremental operating cost attached
  //    to the event (existing event-specific expenses will also spawn for it).
  if (decision.addExtraRace) {
    const eventIds = new Set(next.events.map((evt) => evt.id));
    const extraEventId = uniqueId(eventIds, 'evt-decision-extra-race');
    const fallbackDate = addDaysIso(midSeasonDate(next), 7);
    const raceDate = resolveDate(decision.extraRaceDate, fallbackDate);
    const maxRound = next.events.reduce(
      (max, evt) => Math.max(max, Number.isFinite(evt.roundNumber) ? evt.roundNumber : 0),
      0
    );
    const extraRaceCostMinor = Math.max(
      0,
      Math.round(finiteOr(decision.extraRaceCostMinor, 0))
    );

    const extraRaceEvent: CalendarEvent = {
      id: extraEventId,
      roundNumber: maxRound + 1,
      name: 'Extra Race Weekend (Operational Decision)',
      circuit: 'Additional Event Venue',
      country: 'TBD',
      eventType: 'race_weekend',
      startDate: raceDate,
      endDate: raceDate,
      included: true,
      cancelled: false,
      travelTier: 'domestic',
      distanceKm: 0,
      crewCount: 5,
      nights: 2,
      ...(extraRaceCostMinor > 0 ? { extraOpsCostMinor: extraRaceCostMinor } : {}),
      notes: 'Added via operational decision simulator.',
      provenance: 'user_entered'
    };
    next.events = [...next.events, extraRaceEvent];
  }

  // 3) Hire an additional race engineer / support crew member for every race weekend.
  const engineerPerEventCostMinor = Math.max(
    0,
    Math.round(finiteOr(decision.engineerPerEventCostMinor, 0))
  );
  if (decision.hireExtraEngineer && engineerPerEventCostMinor > 0) {
    const expenseIds = new Set(next.expenses.map((exp) => exp.id));
    const engineerExpense: ExpenseItem = {
      id: uniqueId(expenseIds, 'exp-decision-extra-engineer'),
      name: 'Additional Race Engineer & Support (Operational Decision)',
      category: 'engineering',
      behavior: 'event_specific',
      accountingClass: 'opex',
      amountMinor: engineerPerEventCostMinor,
      currency: next.baseCurrency,
      eventOffsetDays: 0,
      appliesToEventTypes: ['race_weekend'],
      nonRefundablePct: 0,
      provenance: 'user_entered',
      notes: 'Per-race-weekend engineering cost from operational decision simulator.'
    };
    next.expenses = [...next.expenses, engineerExpense];
  }

  // 4) Tyre supplier switch delta (bounded -25%..+25% relative to current multiplier).
  const tyreDeltaPct = clamp(finiteOr(decision.tyreSupplierDeltaPct, 0), -25, 25);
  if (tyreDeltaPct !== 0) {
    const baseTyrePct = Math.max(0, finiteOr(next.assumptions.tyreCostMultiplierPct, 100));
    next.assumptions.tyreCostMultiplierPct = Math.max(0, baseTyrePct + tyreDeltaPct);
  }

  // 5) Incremental extra testing days (on top of existing scenario test days).
  const extraTestingDays = Math.max(0, finiteOr(decision.extraTestingDays, 0));
  if (extraTestingDays > 0) {
    const baseTestDays = Math.max(0, finiteOr(next.assumptions.extraTestDays, 0));
    next.assumptions.extraTestDays = baseTestDays + extraTestingDays;
  }

  // 6) Sponsor timing acceleration / delay relative to current sponsor delay setting.
  const sponsorShiftDays = Math.round(finiteOr(decision.sponsorTimingShiftDays, 0));
  if (sponsorShiftDays !== 0) {
    const baseDelay = Math.round(finiteOr(next.assumptions.sponsorDelayDays, 0));
    next.assumptions.sponsorDelayDays = baseDelay + sponsorShiftDays;
  }

  // 7) Contingency cash injection recorded as a fully committed funding inflow on its date.
  const contingencyInjectionMinor = Math.max(
    0,
    Math.round(finiteOr(decision.contingencyInjectionMinor, 0))
  );
  if (contingencyInjectionMinor > 0) {
    const fundingIds = new Set(next.fundingSources.map((src) => src.id));
    const injectionDate = resolveDate(decision.contingencyInjectionDate, addDaysIso(asOf, 30));
    const injectionSource: FundingSource = {
      id: uniqueId(fundingIds, 'fund-decision-contingency-injection'),
      name: 'Contingency Capital Injection (Operational Decision)',
      counterparty: 'Team Owner / Emergency Backer',
      type: 'investor_funding',
      currency: next.baseCurrency,
      contractedAmountMinor: contingencyInjectionMinor,
      receivedAmountMinor: 0,
      expectedDate: injectionDate,
      status: 'contracted_pending',
      confidencePct: 100,
      isCommitted: true,
      provenance: 'user_entered',
      notes: 'Contingency cash injection from operational decision simulator.'
    };
    next.fundingSources = [...next.fundingSources, injectionSource];
  }

  // 8) Transport & accommodation delta (bounded -30%..+30% relative to current multiplier).
  const transportDeltaPct = clamp(finiteOr(decision.transportAccommDeltaPct, 0), -30, 30);
  if (transportDeltaPct !== 0) {
    const baseTravelPct = Math.max(
      0,
      finiteOr(next.assumptions.travelFreightMultiplierPct, 100)
    );
    next.assumptions.travelFreightMultiplierPct = Math.max(0, baseTravelPct + transportDeltaPct);
  }

  return next;
}

/**
 * Pre-commit counterfactual preview: evaluates the plan before and after the operational
 * decision, returning both full evaluations plus delta KPIs for the decision simulator UI.
 */
export function previewOperationalDecision(
  plan: SeasonPlan,
  decision: OperationalDecisionConfig
): OperationalDecisionPreview {
  const before = evaluateSeasonPlan(plan);
  const modifiedPlan = applyOperationalDecision(plan, decision);
  const after = evaluateSeasonPlan(modifiedPlan);

  return {
    before,
    after,
    modifiedPlan,
    deltaTotalCostMinor: after.totalSeasonBudgetMinor - before.totalSeasonBudgetMinor,
    deltaOperatingProfitMinor: after.operatingProfitMinor - before.operatingProfitMinor,
    deltaMinCashMinor: after.minimumCashBalanceMinor - before.minimumCashBalanceMinor,
    deltaEndCashMinor: after.projectedSeasonEndCashMinor - before.projectedSeasonEndCashMinor,
    deltaPeakGapMinor: after.peakFundingGapMinor - before.peakFundingGapMinor
  };
}
