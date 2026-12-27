import type {
  CalendarEvent,
  RobustEventAllocation,
  RobustOptimizationParams,
  RobustOptimizationResult,
  SeasonPlan
} from './types';
import { expandExpenseEntries } from './cashflow';
import { scaleMinorByPct } from './money';

function isEventMandatory(evt: CalendarEvent, hasExplicitMandatoryFlags: boolean): boolean {
  if (hasExplicitMandatoryFlags) {
    return evt.isMandatory === true;
  }
  // When no explicit flags are set on custom templates, keep Round 1 / Opener mandatory
  // and let tests and subsequent rounds be tradeable under budget & uncertainty Γ.
  return evt.eventType === 'race_weekend' && evt.roundNumber <= 1;
}

function getEventUtility(evt: CalendarEvent): number {
  if (typeof evt.championshipValue === 'number' && Number.isFinite(evt.championshipValue)) {
    return Math.max(0, evt.championshipValue);
  }
  if (evt.eventType === 'race_weekend') return 25;
  if (evt.eventType === 'official_test') return 12;
  return 8;
}

function isTestEvent(evt: CalendarEvent): boolean {
  return evt.eventType === 'official_test' || evt.eventType === 'private_test';
}

/**
 * Exact Bertsimas & Sim (2004) cardinality-constrained worst-case shock:
 * Given minor-unit shocks d_i for all selected events, picks top floor(gamma)
 * shocks in full plus fractional (gamma - floor(gamma)) of the next largest shock.
 */
export function computeBertsimasSimShockMinor(
  shocksMinor: number[],
  gamma: number
): number {
  const safeGamma = Math.max(0, gamma);
  if (safeGamma <= 0 || shocksMinor.length === 0) return 0;

  const sortedDesc = shocksMinor.slice().sort((a, b) => b - a);
  const full = Math.floor(safeGamma);
  const frac = safeGamma - full;

  let penalty = 0;
  for (let i = 0; i < Math.min(full, sortedDesc.length); i++) {
    penalty += sortedDesc[i];
  }
  if (frac > 1e-9 && full < sortedDesc.length) {
    penalty += Math.round(sortedDesc[full] * frac);
  }
  return penalty;
}

interface EventCostProfile {
  event: CalendarEvent;
  nominalCostMinor: number;
  shockMinor: number;
  utilityValue: number;
  isMandatory: boolean;
  isTest: boolean;
}

export function extractEventCostProfiles(
  plan: SeasonPlan,
  shockBandPct: number
): EventCostProfile[] {
  const activeCalendar = plan.events.filter((e) => !e.cancelled);
  const allIncludedPlan: SeasonPlan = {
    ...plan,
    events: activeCalendar.map((e) => ({ ...e, included: true }))
  };

  const outflows = expandExpenseEntries(allIncludedPlan);
  const costByEventId = new Map<string, number>();
  for (const out of outflows) {
    if (!out.eventId) continue;
    costByEventId.set(out.eventId, (costByEventId.get(out.eventId) ?? 0) + out.amountMinor);
  }

  const hasExplicitMandatoryFlags = activeCalendar.some(
    (e) => typeof e.isMandatory === 'boolean'
  );
  const safeShockPct = Math.max(0, Math.min(100, shockBandPct));

  return activeCalendar
    .slice()
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        a.roundNumber - b.roundNumber ||
        a.id.localeCompare(b.id)
    )
    .map((evt) => {
      const nominalCostMinor = costByEventId.get(evt.id) ?? 0;
      const shockMinor = scaleMinorByPct(nominalCostMinor, safeShockPct);
      return {
        event: evt,
        nominalCostMinor,
        shockMinor,
        utilityValue: getEventUtility(evt),
        isMandatory: isEventMandatory(evt, hasExplicitMandatoryFlags),
        isTest: isTestEvent(evt)
      };
    });
}

export function buildDefaultOptimizerParams(plan: SeasonPlan): RobustOptimizationParams {
  const shockBandPct = 20;
  const profiles = extractEventCostProfiles(plan, shockBandPct);
  const fullNominalCostMinor = profiles.reduce((s, p) => s + p.nominalCostMinor, 0);
  const testCount = profiles.filter((p) => p.isTest).length;

  return {
    availableEventBudgetMinor: Math.round(fullNominalCostMinor * 0.95),
    gamma: Math.min(2, Math.max(0, profiles.length)),
    shockBandPct,
    minTestsRequired: testCount > 0 ? 1 : 0
  };
}

/**
 * Exact Bertsimas & Sim (2004) Robust Mixed-Integer Linear Program (MILP) Solver.
 * Pure TypeScript integer minor-unit branch-and-bound optimizer choosing the subset
 * of events that maximizes Championship Utility + Net Budget Surplus tie-breaker
 * while guaranteeing feasibility against any <= Gamma simultaneous event cost shocks.
 */
export function optimizeCalendarRobustMilp(
  plan: SeasonPlan,
  rawParams: Partial<RobustOptimizationParams> = {}
): RobustOptimizationResult {
  const defaults = buildDefaultOptimizerParams(plan);
  const shockBandPct = Math.max(
    0,
    Math.min(100, rawParams.shockBandPct ?? defaults.shockBandPct)
  );
  const profiles = extractEventCostProfiles(plan, shockBandPct);
  const gamma = Math.max(
    0,
    Math.min(profiles.length, rawParams.gamma ?? defaults.gamma)
  );
  const availableBudgetMinor = Math.max(
    0,
    Math.round(rawParams.availableEventBudgetMinor ?? defaults.availableEventBudgetMinor)
  );
  const minTestsRequired = Math.max(0, Math.round(rawParams.minTestsRequired ?? defaults.minTestsRequired));

  const mandatory = profiles.filter((p) => p.isMandatory);
  const optional = profiles
    .filter((p) => !p.isMandatory)
    .slice()
    .sort((a, b) => {
      const ratioA = a.utilityValue / Math.max(1, a.nominalCostMinor);
      const ratioB = b.utilityValue / Math.max(1, b.nominalCostMinor);
      if (Math.abs(ratioB - ratioA) > 1e-12) return ratioB - ratioA;
      return a.nominalCostMinor - b.nominalCostMinor;
    });

  const mandNominalMinor = mandatory.reduce((s, p) => s + p.nominalCostMinor, 0);
  const mandShocks = mandatory.map((p) => p.shockMinor);
  const mandTests = mandatory.filter((p) => p.isTest).length;
  const mandUtility = mandatory.reduce((s, p) => s + p.utilityValue, 0);

  const nOpt = optional.length;
  const suffixUtility = new Array<number>(nOpt + 1).fill(0);
  const suffixTests = new Array<number>(nOpt + 1).fill(0);
  for (let i = nOpt - 1; i >= 0; i--) {
    suffixUtility[i] = suffixUtility[i + 1] + optional[i].utilityValue;
    suffixTests[i] = suffixTests[i + 1] + (optional[i].isTest ? 1 : 0);
  }

  let bestScore = -Infinity;
  let bestChoice = new Array<boolean>(nOpt).fill(false);
  let bestNominalMinor = 0;
  let bestWorstCaseMinor = 0;
  let bestUtility = 0;
  let foundFeasible = false;
  let nodeVisits = 0;
  const MAX_NODES = 500_000;
  let exhausted = true;

  const currentChoice = new Array<boolean>(nOpt).fill(false);
  const selectedShocks: number[] = [...mandShocks];

  // Primary objective: Championship Utility; exact micro-tie-breaker prefers lower nominal cost
  function computeCompositeScore(utility: number, nominalMinor: number): number {
    return utility - nominalMinor / 1e12;
  }

  function search(
    idx: number,
    curNominalMinor: number,
    curUtility: number,
    curTests: number
  ): void {
    nodeVisits++;
    if (nodeVisits > MAX_NODES) {
      exhausted = false;
      return;
    }

    // Feasibility pruning: test requirement lower bound
    if (curTests + suffixTests[idx] < minTestsRequired) {
      return;
    }

    // Upper-bound utility pruning
    if (foundFeasible && curUtility + suffixUtility[idx] < bestUtility - 1e-9) {
      return;
    }

    // Fast nominal budget lower-bound check (robust worst case >= nominal)
    if (curNominalMinor > availableBudgetMinor) {
      return;
    }

    if (idx === nOpt) {
      const shockPenaltyMinor = computeBertsimasSimShockMinor(selectedShocks, gamma);
      const worstCaseMinor = curNominalMinor + shockPenaltyMinor;
      if (worstCaseMinor > availableBudgetMinor) {
        return;
      }
      const score = computeCompositeScore(curUtility, curNominalMinor);
      if (!foundFeasible || score > bestScore) {
        foundFeasible = true;
        bestScore = score;
        bestChoice = currentChoice.slice();
        bestNominalMinor = curNominalMinor;
        bestWorstCaseMinor = worstCaseMinor;
        bestUtility = curUtility;
      }
      return;
    }

    const item = optional[idx];

    // Branch 1: Include item (if nominal doesn't trivially exceed budget)
    if (curNominalMinor + item.nominalCostMinor <= availableBudgetMinor) {
      currentChoice[idx] = true;
      selectedShocks.push(item.shockMinor);
      search(
        idx + 1,
        curNominalMinor + item.nominalCostMinor,
        curUtility + item.utilityValue,
        curTests + (item.isTest ? 1 : 0)
      );
      selectedShocks.pop();
      currentChoice[idx] = false;
    }

    // Branch 2: Exclude item
    search(idx + 1, curNominalMinor, curUtility, curTests);
  }

  search(0, mandNominalMinor, mandUtility, mandTests);

  if (!foundFeasible) {
    const mandWorst =
      mandNominalMinor + computeBertsimasSimShockMinor(mandShocks, gamma);
    const emptyAllocations: RobustEventAllocation[] = profiles.map((p) => ({
      eventId: p.event.id,
      eventName: p.event.name,
      roundNumber: p.event.roundNumber,
      eventType: p.event.eventType,
      isMandatory: p.isMandatory,
      selected: false,
      nominalCostMinor: p.nominalCostMinor,
      worstCaseShockMinor: p.shockMinor,
      worstCaseCostMinor: p.nominalCostMinor + p.shockMinor,
      utilityValue: p.utilityValue
    }));

    return {
      status: 'infeasible',
      isGloballyOptimal: exhausted,
      gamma,
      shockBandPct,
      availableBudgetMinor,
      objectiveValue: 0,
      totalNominalCostMinor: mandNominalMinor,
      robustWorstCaseCostMinor: mandWorst,
      robustBudgetBufferMinor: availableBudgetMinor - mandWorst,
      selectedCount: 0,
      droppedEventIds: profiles.map((p) => p.event.id),
      droppedEventNames: profiles.map((p) => p.event.name),
      allocations: emptyAllocations,
      solverMethod: 'Exact Bertsimas-Sim (2004) Branch-and-Bound MILP',
      mathematicalNote:
        'Mandatory rounds plus minimum test constraint exceed the robust event budget envelope under the current Γ uncertainty budget.'
    };
  }

  const chosenIds = new Set<string>(mandatory.map((m) => m.event.id));
  for (let i = 0; i < nOpt; i++) {
    if (bestChoice[i]) {
      chosenIds.add(optional[i].event.id);
    }
  }

  const allocations: RobustEventAllocation[] = profiles.map((p) => ({
    eventId: p.event.id,
    eventName: p.event.name,
    roundNumber: p.event.roundNumber,
    eventType: p.event.eventType,
    isMandatory: p.isMandatory,
    selected: chosenIds.has(p.event.id),
    nominalCostMinor: p.nominalCostMinor,
    worstCaseShockMinor: p.shockMinor,
    worstCaseCostMinor: p.nominalCostMinor + p.shockMinor,
    utilityValue: p.utilityValue
  }));

  const dropped = allocations.filter((a) => !a.selected);

  return {
    status: 'optimal',
    isGloballyOptimal: exhausted,
    gamma,
    shockBandPct,
    availableBudgetMinor,
    objectiveValue: Number(bestUtility.toFixed(2)),
    totalNominalCostMinor: bestNominalMinor,
    robustWorstCaseCostMinor: bestWorstCaseMinor,
    robustBudgetBufferMinor: availableBudgetMinor - bestWorstCaseMinor,
    selectedCount: allocations.length - dropped.length,
    droppedEventIds: dropped.map((d) => d.eventId),
    droppedEventNames: dropped.map((d) => d.eventName),
    allocations,
    solverMethod: 'Exact Bertsimas-Sim (2004) Branch-and-Bound MILP',
    mathematicalNote: `Guarantees budget feasibility against any Γ = ${gamma.toFixed(
      1
    )} simultaneous +${shockBandPct}% event cost shocks.`
  };
}

/**
 * Returns a cloned SeasonPlan with event `included` flags updated to match the MILP result.
 */
export function applyRobustOptimizationToPlan(
  plan: SeasonPlan,
  result: RobustOptimizationResult
): SeasonPlan {
  const selectedById = new Map(result.allocations.map((a) => [a.eventId, a.selected]));
  return {
    ...plan,
    events: plan.events.map((evt) => {
      if (evt.cancelled || !selectedById.has(evt.id)) return evt;
      return { ...evt, included: selectedById.get(evt.id)! };
    }),
    updatedAt: new Date().toISOString()
  };
}
