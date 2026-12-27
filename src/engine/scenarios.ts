import type {
  ScenarioAssumptions,
  SeasonPlan,
  SensitivityBar
} from './types';
import { addDaysIso } from './cashflow';
import { evaluateSeasonPlan } from './ledger';
import { isValidIsoDate } from './validation';

export interface ScenarioPreset {
  id: string;
  name: string;
  description: string;
  apply: (plan: SeasonPlan) => SeasonPlan;
}

export interface ScenarioComparisonRow {
  label: string;
  totalBudgetMinor: number;
  operatingProfitMinor: number;
  minimumCashBalanceMinor: number;
  peakFundingGapMinor: number;
  projectedSeasonEndCashMinor: number;
  dateOfFirstShortfall: string | null;
  reserveAdjustedMinCashMinor: number;
}

/**
 * Deep clone a SeasonPlan without relying on DOM/React or structuredClone.
 * Every scenario preset operates on a cloned plan so callers' baseline plans are never mutated.
 */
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

function withAssumptions(plan: SeasonPlan, patch: Partial<ScenarioAssumptions>): SeasonPlan {
  const next = clonePlan(plan);
  next.assumptions = {
    ...next.assumptions,
    ...patch
  };
  return next;
}

function safeAsOf(plan: SeasonPlan): string {
  return isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
}

function activeEventsSorted(plan: SeasonPlan): SeasonPlan['events'] {
  return plan.events
    .filter((evt) => evt.included && !evt.cancelled)
    .slice()
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        a.roundNumber - b.roundNumber ||
        a.id.localeCompare(b.id)
    );
}

function midSeasonDate(plan: SeasonPlan): string {
  const active = activeEventsSorted(plan);
  if (active.length > 0) {
    const mid = active[Math.floor(active.length / 2)];
    if (isValidIsoDate(mid.startDate)) return mid.startDate;
  }
  return addDaysIso(safeAsOf(plan), 140);
}

function baseBudgetMinor(plan: SeasonPlan): number {
  const evaluation = evaluateSeasonPlan(plan);
  return Math.max(0, Math.round(evaluation.totalSeasonBudgetMinor));
}

function applyBaseCase(plan: SeasonPlan): SeasonPlan {
  const next = clonePlan(plan);
  delete next.assumptions.accidentShockDate;
  delete next.assumptions.unexpectedMaintenanceDate;
  next.events = next.events.map((evt) => ({ ...evt, cancelled: false }));
  next.assumptions = {
    ...next.assumptions,
    tyreCostMultiplierPct: 100,
    travelFreightMultiplierPct: 100,
    fuelSparesMultiplierPct: 100,
    crewRateMultiplierPct: 100,
    sponsorDelayDays: 0,
    primarySponsorSurvivalPct: 100,
    prizeMoneyMultiplierPct: 100,
    fxShockPct: 0,
    extraTestDays: 0,
    accidentDamageReserveMinor: 0,
    unexpectedMaintenanceMinor: 0
  };
  return next;
}

function applyBestCase(plan: SeasonPlan): SeasonPlan {
  const mid = midSeasonDate(plan);
  return withAssumptions(plan, {
    tyreCostMultiplierPct: 90,
    travelFreightMultiplierPct: 88,
    fuelSparesMultiplierPct: 95,
    crewRateMultiplierPct: 95,
    sponsorDelayDays: -35,
    primarySponsorSurvivalPct: 100,
    prizeMoneyMultiplierPct: 110,
    fxShockPct: 0,
    extraTestDays: 0,
    accidentDamageReserveMinor: 0,
    accidentShockDate: mid,
    unexpectedMaintenanceMinor: 0,
    unexpectedMaintenanceDate: addDaysIso(mid, 14)
  });
}

function applyWorstCase(plan: SeasonPlan): SeasonPlan {
  const mid = midSeasonDate(plan);
  const budget = baseBudgetMinor(plan);
  return withAssumptions(plan, {
    tyreCostMultiplierPct: 125,
    travelFreightMultiplierPct: 130,
    fuelSparesMultiplierPct: 120,
    crewRateMultiplierPct: 115,
    sponsorDelayDays: 45,
    primarySponsorSurvivalPct: 50,
    prizeMoneyMultiplierPct: 50,
    fxShockPct: 12,
    extraTestDays: 4,
    accidentDamageReserveMinor: Math.round(budget * 0.1),
    accidentShockDate: mid,
    unexpectedMaintenanceMinor: Math.round(budget * 0.07),
    unexpectedMaintenanceDate: addDaysIso(mid, 14)
  });
}

function applyRaceCancellation(plan: SeasonPlan): SeasonPlan {
  const next = clonePlan(plan);
  const raceWeekends = next.events
    .filter((evt) => evt.eventType === 'race_weekend' && evt.included && !evt.cancelled)
    .slice()
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        a.roundNumber - b.roundNumber ||
        a.id.localeCompare(b.id)
    );

  // "Final non-opener race weekend": cancel the last race weekend in the season,
  // provided there is more than one race weekend (so the opener is never selected).
  if (raceWeekends.length > 1) {
    const finalRace = raceWeekends[raceWeekends.length - 1];
    next.events = next.events.map((evt) =>
      evt.id === finalRace.id ? { ...evt, cancelled: true } : evt
    );
  }
  return next;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'base-case',
    name: 'Base Case',
    description:
      'Resets all scenario stress levers to the baseline plan assumptions (100% multipliers, no sponsor delay or withdrawal, no extra tests or accident/maintenance shocks).',
    apply: applyBaseCase
  },
  {
    id: 'best-case',
    name: 'Best Case',
    description:
      'Favourable operating environment: tyre, travel, fuel/spares and crew rates ease, sponsors pay 35 days early (ahead of mid-season spend), prize money outperforms and no accident or maintenance shocks occur.',
    apply: applyBestCase
  },
  {
    id: 'worst-case',
    name: 'Worst Case',
    description:
      'Stacked downside stress: +25% tyres, +30% travel/freight, +20% fuel/spares, +15% crew rates, +45 day sponsor delays, 50% primary sponsor survival, -50% prize money, +12% FX shock, +4 test days and accident/maintenance shocks.',
    apply: applyWorstCase
  },
  {
    id: 'sponsor-delay',
    name: 'Sponsor Payment Delay (+45d)',
    description:
      'Delays all unpaid sponsorship receipts by 45 calendar days, stressing mid-season liquidity even when the season remains profitable.',
    apply: (plan) => withAssumptions(plan, { sponsorDelayDays: 45 })
  },
  {
    id: 'sponsor-withdrawal',
    name: 'Sponsor Withdrawal (Primary Sponsor 0%)',
    description:
      'Primary (largest) sponsor withdraws: survival drops to 0%, removing all of its unpaid tranches from projected cash receipts.',
    apply: (plan) => withAssumptions(plan, { primarySponsorSurvivalPct: 0 })
  },
  {
    id: 'tyre-costs',
    name: 'Increased Tyre Costs (+25%)',
    description: 'Control tyre allocation and all tyre-category expenses increase by 25%.',
    apply: (plan) => withAssumptions(plan, { tyreCostMultiplierPct: 125 })
  },
  {
    id: 'travel-freight',
    name: 'Increased Travel & Freight (+30%)',
    description:
      'Travel, accommodation and freight/logistics costs increase by 30% across all active events.',
    apply: (plan) => withAssumptions(plan, { travelFreightMultiplierPct: 130 })
  },
  {
    id: 'accident-shock',
    name: 'Major Accident Damage Shock',
    description:
      'Adds an unbudgeted mid-season accident repair shock equal to 10% of the base season budget, hitting cash in the middle of the calendar.',
    apply: (plan) => {
      const mid = midSeasonDate(plan);
      const shockMinor = Math.round(baseBudgetMinor(plan) * 0.1);
      return withAssumptions(plan, {
        accidentDamageReserveMinor: Math.max(0, shockMinor),
        accidentShockDate: mid
      });
    }
  },
  {
    id: 'extra-testing',
    name: 'Additional Testing (+4 days)',
    description:
      'Adds four extra private test days charged at the plan\u2019s extra test day cost, payable ahead of the first race weekend.',
    apply: (plan) => withAssumptions(plan, { extraTestDays: 4 })
  },
  {
    id: 'prize-money-cut',
    name: 'Reduced Prize Money (-50%)',
    description: 'End-of-season championship prize money is halved to 50% of its expected value.',
    apply: (plan) => withAssumptions(plan, { prizeMoneyMultiplierPct: 50 })
  },
  {
    id: 'race-cancellation',
    name: 'Race Cancellation',
    description:
      'Cancels the final non-opener race weekend of the season; event-specific costs are reduced to their non-refundable portions only.',
    apply: applyRaceCancellation
  },
  {
    id: 'fx-shock',
    name: 'Adverse FX Shock (+12%)',
    description:
      'Applies a +12% adverse exchange-rate shock to all non-base-currency transactions.',
    apply: (plan) => withAssumptions(plan, { fxShockPct: 12 })
  },
  {
    id: 'engine-rebuild',
    name: 'Unexpected Maintenance / Engine Rebuild',
    description:
      'Adds an unbudgeted mid/late-season powertrain rebuild and repair provision equal to 7% of the base season budget.',
    apply: (plan) => {
      const mid = midSeasonDate(plan);
      const maintenanceMinor = Math.round(baseBudgetMinor(plan) * 0.07);
      return withAssumptions(plan, {
        unexpectedMaintenanceMinor: Math.max(0, maintenanceMinor),
        unexpectedMaintenanceDate: addDaysIso(mid, 14)
      });
    }
  }
];

const PRESET_ALIASES: Record<string, string> = {
  base: 'base-case',
  baseline: 'base-case',
  best: 'best-case',
  worst: 'worst-case',
  'sponsor-payment-delay': 'sponsor-delay',
  'sponsor-delay-45': 'sponsor-delay',
  'delayed-sponsor-payments': 'sponsor-delay',
  'primary-sponsor-withdrawal': 'sponsor-withdrawal',
  'sponsor-withdrawal-0': 'sponsor-withdrawal',
  'increased-tyre-costs': 'tyre-costs',
  'tyre-costs-25': 'tyre-costs',
  'increased-travel-freight': 'travel-freight',
  'travel-freight-30': 'travel-freight',
  'major-accident-damage-shock': 'accident-shock',
  'accident-damage-shock': 'accident-shock',
  'accident-damage': 'accident-shock',
  'additional-testing': 'extra-testing',
  'extra-testing-4': 'extra-testing',
  'additional-testing-4': 'extra-testing',
  'reduced-prize-money': 'prize-money-cut',
  'prize-cut': 'prize-money-cut',
  'prize-money-50': 'prize-money-cut',
  'cancellation': 'race-cancellation',
  'race-cancel': 'race-cancellation',
  'adverse-fx-shock': 'fx-shock',
  'fx-shock-12': 'fx-shock',
  'unexpected-maintenance': 'engine-rebuild',
  'maintenance-rebuild': 'engine-rebuild',
  'engine-rebuild-shock': 'engine-rebuild'
};

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Apply a scenario preset by id (case/slug tolerant, with common aliases and exact name fallback).
 * Unknown preset ids safely return a cloned, unmodified plan.
 */
export function applyScenarioPreset(plan: SeasonPlan, presetId: string): SeasonPlan {
  if (typeof presetId !== 'string' || presetId.trim().length === 0) {
    return clonePlan(plan);
  }
  const normalized = normalizeKey(presetId);
  const canonical = PRESET_ALIASES[normalized] ?? normalized;
  const lowerRaw = presetId.trim().toLowerCase();

  const preset =
    SCENARIO_PRESETS.find((p) => p.id === canonical) ??
    SCENARIO_PRESETS.find((p) => p.id === lowerRaw) ??
    SCENARIO_PRESETS.find((p) => normalizeKey(p.id) === canonical) ??
    SCENARIO_PRESETS.find((p) => p.name.toLowerCase() === lowerRaw) ??
    SCENARIO_PRESETS.find((p) => normalizeKey(p.name) === normalized);

  if (!preset) {
    return clonePlan(plan);
  }
  return preset.apply(plan);
}

/**
 * Evaluate several labelled plans and return compact, table-ready comparison rows.
 * Input order is preserved.
 */
export function comparePlans(
  plans: Array<{ label: string; plan: SeasonPlan }>
): ScenarioComparisonRow[] {
  return plans.map(({ label, plan }) => {
    const evaluation = evaluateSeasonPlan(plan);
    return {
      label,
      totalBudgetMinor: evaluation.totalSeasonBudgetMinor,
      operatingProfitMinor: evaluation.operatingProfitMinor,
      minimumCashBalanceMinor: evaluation.minimumCashBalanceMinor,
      peakFundingGapMinor: evaluation.peakFundingGapMinor,
      projectedSeasonEndCashMinor: evaluation.projectedSeasonEndCashMinor,
      dateOfFirstShortfall: evaluation.dateOfFirstShortfall,
      reserveAdjustedMinCashMinor: evaluation.reserveAdjustedMinCashMinor
    };
  });
}

/**
 * One-at-a-time Tornado sensitivity across seven operating levers.
 * Each bar compares the low and high endpoint of the lever against the base plan,
 * and bars are sorted by absolute minimum-cash swing (descending).
 */
export function computeSensitivityTornado(plan: SeasonPlan): SensitivityBar[] {
  const baseEvaluation = evaluateSeasonPlan(plan);
  const baseMinCashMinor = baseEvaluation.minimumCashBalanceMinor;
  const baseProfitMinor = baseEvaluation.operatingProfitMinor;

  const crashShockHighMinor = Math.max(
    0,
    Math.round(baseEvaluation.projectedOpexMinor * 0.15)
  );

  const buildBar = (
    variableKey: string,
    label: string,
    lowLabel: string,
    highLabel: string,
    lowPatch: Partial<ScenarioAssumptions>,
    highPatch: Partial<ScenarioAssumptions>
  ): SensitivityBar => {
    const lowEvaluation = evaluateSeasonPlan(withAssumptions(plan, lowPatch));
    const highEvaluation = evaluateSeasonPlan(withAssumptions(plan, highPatch));

    const lowMinCashMinor = lowEvaluation.minimumCashBalanceMinor;
    const highMinCashMinor = highEvaluation.minimumCashBalanceMinor;
    const lowProfitMinor = lowEvaluation.operatingProfitMinor;
    const highProfitMinor = highEvaluation.operatingProfitMinor;

    return {
      variableKey,
      label,
      lowLabel,
      highLabel,
      baseMinCashMinor,
      lowMinCashMinor,
      highMinCashMinor,
      liquiditySwingMinor: Math.abs(highMinCashMinor - lowMinCashMinor),
      baseProfitMinor,
      lowProfitMinor,
      highProfitMinor,
      profitSwingMinor: Math.abs(highProfitMinor - lowProfitMinor)
    };
  };

  const bars: SensitivityBar[] = [
    buildBar(
      'sponsor_timing',
      'Sponsor Payment Timing',
      '-30d',
      '+45d',
      { sponsorDelayDays: -30 },
      { sponsorDelayDays: 45 }
    ),
    buildBar(
      'tyre_cost',
      'Tyre Cost Multiplier',
      '85%',
      '130%',
      { tyreCostMultiplierPct: 85 },
      { tyreCostMultiplierPct: 130 }
    ),
    buildBar(
      'travel_freight',
      'Travel & Freight Multiplier',
      '85%',
      '130%',
      { travelFreightMultiplierPct: 85 },
      { travelFreightMultiplierPct: 130 }
    ),
    buildBar(
      'primary_sponsor_survival',
      'Primary Sponsor Survival',
      '100% intact',
      '50% cut',
      { primarySponsorSurvivalPct: 100 },
      { primarySponsorSurvivalPct: 50 }
    ),
    buildBar(
      'crash_damage',
      'Crash Damage Shock',
      '0% of OpEx',
      '15% of OpEx',
      { accidentDamageReserveMinor: 0 },
      { accidentDamageReserveMinor: crashShockHighMinor }
    ),
    buildBar(
      'extra_test_days',
      'Extra Test Days',
      '0 days',
      '+4 days',
      { extraTestDays: 0 },
      { extraTestDays: 4 }
    ),
    buildBar(
      'fx_shock',
      'FX Rate Shock',
      '-10%',
      '+15%',
      { fxShockPct: -10 },
      { fxShockPct: 15 }
    )
  ];

  return bars.sort((a, b) => b.liquiditySwingMinor - a.liquiditySwingMinor);
}
