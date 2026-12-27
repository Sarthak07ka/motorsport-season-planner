import type {
  MonteCarloConfig,
  MonteCarloResult,
  MonteCarloSeriesPoint,
  SeasonPlan
} from './types';
import { addDaysIso, listMonthsBetween } from './cashflow';
import { evaluateSeasonPlan } from './ledger';
import { scaleMinorByPct } from './money';
import { isValidIsoDate } from './validation';

/**
 * Baseline Monte Carlo configuration. `buildDefaultMonteCarloConfig(plan)` clones this
 * and scales crash-cost assumptions to the plan's operating cost base.
 */
export const DEFAULT_MONTE_CARLO_CONFIG: MonteCarloConfig = {
  seed: 42,
  iterations: 1000,
  tyreVolatilityPct: 12,
  travelVolatilityPct: 12,
  crashProbabilityPerRoundPct: 25,
  crashCostMeanMinor: 0,
  crashCostMaxMinor: 0,
  sponsorDelayStdDays: 18,
  sponsorDefaultProbabilityPct: 8
};

/**
 * Build a sensible deterministic default Monte Carlo configuration for a plan.
 * Crash severity is scaled from projected OpEx (falling back to total budget)
 * so the defaults work across currencies and championship tiers.
 */
export function buildDefaultMonteCarloConfig(plan: SeasonPlan): MonteCarloConfig {
  const baseline = evaluateSeasonPlan(plan);
  const costBase =
    baseline.projectedOpexMinor > 0 ? baseline.projectedOpexMinor : baseline.totalSeasonBudgetMinor;
  const crashCostMeanMinor = Math.max(0, Math.round(costBase * 0.05));
  const crashCostMaxMinor = Math.max(crashCostMeanMinor, Math.round(costBase * 0.15));

  return {
    ...DEFAULT_MONTE_CARLO_CONFIG,
    crashCostMeanMinor,
    crashCostMaxMinor
  };
}

/**
 * Mulberry32 seeded PRNG. Returns a deterministic generator producing floats in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampFinite(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function sanitizeConfig(config: MonteCarloConfig): MonteCarloConfig {
  const seed = Number.isFinite(config.seed)
    ? Math.trunc(config.seed) >>> 0
    : DEFAULT_MONTE_CARLO_CONFIG.seed;
  const iterationsRaw = Number.isFinite(config.iterations)
    ? Math.round(config.iterations)
    : DEFAULT_MONTE_CARLO_CONFIG.iterations;
  const iterations = Math.min(3000, Math.max(100, iterationsRaw));

  const crashCostMeanMinor = Number.isFinite(config.crashCostMeanMinor)
    ? Math.max(0, Math.round(config.crashCostMeanMinor))
    : 0;
  const crashCostMaxRaw = Number.isFinite(config.crashCostMaxMinor)
    ? Math.max(0, Math.round(config.crashCostMaxMinor))
    : 0;

  return {
    seed,
    iterations,
    tyreVolatilityPct: clampFinite(
      config.tyreVolatilityPct,
      0,
      100,
      DEFAULT_MONTE_CARLO_CONFIG.tyreVolatilityPct
    ),
    travelVolatilityPct: clampFinite(
      config.travelVolatilityPct,
      0,
      100,
      DEFAULT_MONTE_CARLO_CONFIG.travelVolatilityPct
    ),
    crashProbabilityPerRoundPct: clampFinite(
      config.crashProbabilityPerRoundPct,
      0,
      100,
      DEFAULT_MONTE_CARLO_CONFIG.crashProbabilityPerRoundPct
    ),
    crashCostMeanMinor,
    crashCostMaxMinor: Math.max(crashCostMeanMinor, crashCostMaxRaw),
    sponsorDelayStdDays: clampFinite(
      config.sponsorDelayStdDays,
      0,
      365,
      DEFAULT_MONTE_CARLO_CONFIG.sponsorDelayStdDays
    ),
    sponsorDefaultProbabilityPct: clampFinite(
      config.sponsorDefaultProbabilityPct,
      0,
      100,
      DEFAULT_MONTE_CARLO_CONFIG.sponsorDefaultProbabilityPct
    )
  };
}

function sampleTriangular(
  min: number,
  mode: number,
  max: number,
  rand: () => number
): number {
  if (max <= min) return min;
  const safeMode = Math.min(max, Math.max(min, mode));
  const u = rand();
  const c = (safeMode - min) / (max - min);
  if (u < c) {
    return min + Math.sqrt(u * (max - min) * (safeMode - min));
  }
  return max - Math.sqrt((1 - u) * (max - min) * (max - safeMode));
}

function sampleSymmetricMultiplierPct(volatilityPct: number, rand: () => number): number {
  const vol = Math.max(0, Math.min(100, volatilityPct));
  if (vol === 0) return 100;
  return sampleTriangular(100 - vol, 100, 100 + vol, rand);
}

function sampleStandardNormal(rand: () => number): number {
  const u1 = Math.max(1e-12, Math.min(1 - 1e-12, rand()));
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function sampleCrashCostMinor(meanMinor: number, maxMinor: number, rand: () => number): number {
  const mean = Math.max(0, meanMinor);
  const max = Math.max(mean, maxMinor);
  const min = Math.max(0, mean - (max - mean));
  const mode = Math.min(max, Math.max(min, mean));
  return Math.max(0, Math.round(sampleTriangular(min, mode, max, rand)));
}

function drawBernoulli(probabilityPct: number, rand: () => number): boolean {
  const p = Math.max(0, Math.min(100, probabilityPct)) / 100;
  return rand() < p;
}

function percentile(sortedAsc: number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const rank = ((sortedAsc.length - 1) * p) / 100;
  const lower = Math.floor(rank);
  const upper = Math.ceil(rank);
  if (lower === upper) return sortedAsc[lower];
  const fraction = rank - lower;
  return Math.round(sortedAsc[lower] + (sortedAsc[upper] - sortedAsc[lower]) * fraction);
}

function formatMonthLabel(ym: string): string {
  const parts = ym.split('-').map(Number);
  if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return ym;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, 1));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

type OutflowKind = 'tyre' | 'travel' | 'other' | 'inflow';

interface BaseSimEntry {
  id: string;
  date: string;
  direction: 'inflow' | 'outflow';
  amountMinor: number;
  isUnpaidSponsor: boolean;
  outflowKind: OutflowKind;
}

interface SimEntry {
  id: string;
  date: string;
  direction: 'inflow' | 'outflow';
  amountMinor: number;
}

function compareSimEntries(a: SimEntry, b: SimEntry): number {
  const byDate = a.date.localeCompare(b.date);
  if (byDate !== 0) return byDate;
  if (a.direction !== b.direction) return a.direction === 'inflow' ? -1 : 1;
  return a.id.localeCompare(b.id);
}

/**
 * Seeded Monte Carlo cash-flow simulation.
 *
 * Works from the deterministic baseline ledger (never mutating the input plan),
 * applies per-iteration cost drift, crash outflows, sponsor timing jitter and sponsor
 * tranche defaults, then rebuilds a dated running ledger plus monthly closing trajectory
 * for every iteration.
 */
export function runMonteCarloSimulation(
  plan: SeasonPlan,
  config: MonteCarloConfig
): MonteCarloResult {
  const effectiveConfig = sanitizeConfig(config);
  const iterations = effectiveConfig.iterations;
  const baseline = evaluateSeasonPlan(plan);
  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const openingCashMinor = Math.round(plan.assumptions.openingCashMinor);
  const reserveTargetMinor = Math.max(0, Math.round(plan.assumptions.contingencyReserveTargetMinor));

  const expenseCategoryById = new Map<string, string>();
  for (const exp of plan.expenses) {
    expenseCategoryById.set(exp.id, exp.category);
  }

  // Normalise baseline ledger entries into the compact simulation form.
  const baseEntries: BaseSimEntry[] = baseline.ledger.map((entry) => {
    const isUnpaidSponsor =
      entry.direction === 'inflow' &&
      entry.categoryOrSourceType === 'sponsorship' &&
      entry.certaintyTier !== 'received' &&
      !entry.id.endsWith('-rec');

    let outflowKind: OutflowKind = 'inflow';
    if (entry.direction === 'outflow') {
      const category = expenseCategoryById.get(entry.sourceItemId) ?? entry.categoryOrSourceType;
      if (category === 'tyres') outflowKind = 'tyre';
      else if (category === 'travel' || category === 'accommodation' || category === 'freight') {
        outflowKind = 'travel';
      } else {
        outflowKind = 'other';
      }
    }

    return {
      id: entry.id,
      date: entry.date,
      direction: entry.direction,
      amountMinor: entry.amountMinor,
      isUnpaidSponsor,
      outflowKind
    };
  });

  const unpaidSponsorIndices: number[] = [];
  const sponsorSlotByBaseIndex = new Map<number, number>();
  baseEntries.forEach((entry, index) => {
    if (entry.isUnpaidSponsor) {
      sponsorSlotByBaseIndex.set(index, unpaidSponsorIndices.length);
      unpaidSponsorIndices.push(index);
    }
  });

  // Active race weekends eligible for independent crash damage draws.
  const activeRaceWeekends = plan.events
    .filter((evt) => evt.included && !evt.cancelled && evt.eventType === 'race_weekend')
    .slice()
    .sort(
      (a, b) =>
        a.startDate.localeCompare(b.startDate) ||
        a.roundNumber - b.roundNumber ||
        a.id.localeCompare(b.id)
    );
  const crashDates = activeRaceWeekends.map((evt) => {
    const raw = isValidIsoDate(evt.startDate) ? evt.startDate : asOf;
    return raw < asOf ? asOf : raw;
  });

  // Fixed monthly horizon shared by every run (extends only if sponsor jitter or a
  // crash date can fall beyond the deterministic ledger's final month).
  const baseMonthly = baseline.monthlyCashFlow;
  const baseMonthlyByKey = new Map(baseMonthly.map((point) => [point.periodKey, point]));
  const startYm = baseMonthly[0]?.periodKey ?? asOf.slice(0, 7);
  const maxShiftDays = Math.ceil(3 * effectiveConfig.sponsorDelayStdDays);

  let lastRelevantDate = asOf;
  for (const entry of baseEntries) {
    if (entry.date > lastRelevantDate) lastRelevantDate = entry.date;
  }
  for (const entry of baseEntries) {
    if (entry.isUnpaidSponsor) {
      const potentialDate = addDaysIso(entry.date, maxShiftDays);
      if (potentialDate > lastRelevantDate) lastRelevantDate = potentialDate;
    }
  }
  for (const date of crashDates) {
    if (date > lastRelevantDate) lastRelevantDate = date;
  }

  const lastBaseYm = baseMonthly[baseMonthly.length - 1]?.periodKey ?? startYm;
  let endYm = lastRelevantDate.slice(0, 7);
  if (lastBaseYm > endYm) endYm = lastBaseYm;

  let months = listMonthsBetween(startYm, endYm);
  if (months.length === 0) months = [startYm];

  const monthIndexByKey = new Map<string, number>();
  months.forEach((ym, index) => monthIndexByKey.set(ym, index));

  const monthlyRuns: number[][] = Array.from({ length: months.length }, () =>
    new Array<number>(iterations)
  );
  const minCashRuns = new Array<number>(iterations);
  const endCashRuns = new Array<number>(iterations);

  const rand = mulberry32(effectiveConfig.seed);

  for (let iter = 0; iter < iterations; iter++) {
    // 1) Cost drift: triangular around 100% with symmetric +/- volatility bounds.
    const tyreMultiplierPct = sampleSymmetricMultiplierPct(
      effectiveConfig.tyreVolatilityPct,
      rand
    );
    const travelMultiplierPct = sampleSymmetricMultiplierPct(
      effectiveConfig.travelVolatilityPct,
      rand
    );

    // 2) Crash damage events: Bernoulli per active race weekend, triangular severity
    //    centred on crashCostMeanMinor and capped by crashCostMaxMinor.
    const crashOutflows: Array<{ date: string; amountMinor: number }> = [];
    for (const date of crashDates) {
      if (drawBernoulli(effectiveConfig.crashProbabilityPerRoundPct, rand)) {
        const costMinor = sampleCrashCostMinor(
          effectiveConfig.crashCostMeanMinor,
          effectiveConfig.crashCostMaxMinor,
          rand
        );
        if (costMinor > 0) {
          crashOutflows.push({ date, amountMinor: costMinor });
        }
      }
    }

    // 3) One macro sponsor timing jitter draw per run (normal, clamped to +/-3 sigma).
    let sponsorShiftDays = 0;
    if (effectiveConfig.sponsorDelayStdDays > 0) {
      const z = Math.max(-3, Math.min(3, sampleStandardNormal(rand)));
      sponsorShiftDays = Math.round(z * effectiveConfig.sponsorDelayStdDays);
    }

    // 4) Sponsor tranche default draws (Bernoulli on each unpaid, non-received tranche).
    const sponsorDefaultFlags = new Array<boolean>(unpaidSponsorIndices.length);
    for (let s = 0; s < unpaidSponsorIndices.length; s++) {
      sponsorDefaultFlags[s] = drawBernoulli(effectiveConfig.sponsorDefaultProbabilityPct, rand);
    }

    const adjusted: SimEntry[] = [];

    for (let i = 0; i < baseEntries.length; i++) {
      const entry = baseEntries[i];

      if (entry.isUnpaidSponsor) {
        const slot = sponsorSlotByBaseIndex.get(i) ?? -1;
        if (slot >= 0 && sponsorDefaultFlags[slot]) continue;

        let shiftedDate = addDaysIso(entry.date, sponsorShiftDays);
        if (shiftedDate < asOf) shiftedDate = asOf;
        adjusted.push({
          id: entry.id,
          date: shiftedDate,
          direction: entry.direction,
          amountMinor: entry.amountMinor
        });
        continue;
      }

      if (entry.direction === 'outflow' && entry.outflowKind === 'tyre') {
        adjusted.push({
          id: entry.id,
          date: entry.date,
          direction: 'outflow',
          amountMinor: scaleMinorByPct(entry.amountMinor, tyreMultiplierPct)
        });
        continue;
      }

      if (entry.direction === 'outflow' && entry.outflowKind === 'travel') {
        adjusted.push({
          id: entry.id,
          date: entry.date,
          direction: 'outflow',
          amountMinor: scaleMinorByPct(entry.amountMinor, travelMultiplierPct)
        });
        continue;
      }

      adjusted.push({
        id: entry.id,
        date: entry.date,
        direction: entry.direction,
        amountMinor: entry.amountMinor
      });
    }

    for (let c = 0; c < crashOutflows.length; c++) {
      adjusted.push({
        id: `mc-crash-${iter}-${c}`,
        date: crashOutflows[c].date,
        direction: 'outflow',
        amountMinor: crashOutflows[c].amountMinor
      });
    }

    adjusted.sort(compareSimEntries);

    const inflowByMonth = new Array<number>(months.length).fill(0);
    const outflowByMonth = new Array<number>(months.length).fill(0);

    let balance = openingCashMinor;
    let minCash = openingCashMinor;

    for (let i = 0; i < adjusted.length; i++) {
      const entry = adjusted[i];
      const monthIndex = monthIndexByKey.get(entry.date.slice(0, 7));

      if (entry.direction === 'inflow') {
        balance += entry.amountMinor;
        if (monthIndex !== undefined) inflowByMonth[monthIndex] += entry.amountMinor;
      } else {
        balance -= entry.amountMinor;
        if (monthIndex !== undefined) outflowByMonth[monthIndex] += entry.amountMinor;
      }

      const next = adjusted[i + 1];
      if (!next || next.date !== entry.date) {
        if (balance < minCash) minCash = balance;
      }
    }

    let rolling = openingCashMinor;
    for (let m = 0; m < months.length; m++) {
      rolling += inflowByMonth[m] - outflowByMonth[m];
      monthlyRuns[m][iter] = rolling;
    }

    minCashRuns[iter] = minCash;
    endCashRuns[iter] = balance;
  }

  const sortedMinCash = minCashRuns.slice().sort((a, b) => a - b);
  const sortedEndCash = endCashRuns.slice().sort((a, b) => a - b);

  let shortfallCount = 0;
  let reserveBreachCount = 0;
  let minCashSum = 0;
  for (const value of minCashRuns) {
    if (value < 0) shortfallCount += 1;
    if (value < reserveTargetMinor) reserveBreachCount += 1;
    minCashSum += value;
  }

  const cvarTailCount = Math.max(1, Math.ceil(iterations * 0.1));
  let cvarSum = 0;
  for (let i = 0; i < cvarTailCount; i++) {
    cvarSum += sortedMinCash[i];
  }

  const fanChartSeries: MonteCarloSeriesPoint[] = [];
  let deterministicCarry = openingCashMinor;
  for (let m = 0; m < months.length; m++) {
    const ym = months[m];
    const basePoint = baseMonthlyByKey.get(ym);
    if (basePoint) deterministicCarry = basePoint.closingCashMinor;

    const monthlySorted = monthlyRuns[m].slice().sort((a, b) => a - b);
    fanChartSeries.push({
      periodLabel: basePoint?.label ?? formatMonthLabel(ym),
      date: basePoint?.startDate ?? `${ym}-01`,
      p10Minor: percentile(monthlySorted, 10),
      p50Minor: percentile(monthlySorted, 50),
      p90Minor: percentile(monthlySorted, 90),
      deterministicMinor: deterministicCarry
    });
  }

  const limitations: string[] = [
    'Shock draws (tyre cost drift, travel and freight drift, crash events, sponsor timing jitter and sponsor tranche defaults) are sampled independently; real-world correlation between cost shocks, sponsor behaviour and on-track incidents is not modelled.',
    'Tyre and travel/freight volatility use bounded symmetric triangular distributions around 100%; extreme tail outcomes outside the configured +/- volatility bands are excluded by construction.',
    'Crash damage is modelled as an independent Bernoulli event per active race weekend with a bounded triangular severity centred on crashCostMeanMinor up to crashCostMaxMinor; multi-car collisions, chassis write-offs and insurance recoveries are not modelled.',
    'Correlated championship-wide race cancellations, weather washouts, series-wide cost inflation and catastrophic sponsor insolvency beyond the configured per-tranche default probability are not modelled.',
    'Monthly fan-chart points are month-end closing cash balances, while minimum cash, shortfall and CVaR metrics use dated daily ledger ordering; intraday timing, credit facilities, taxes and financing covenants are excluded.',
    'Simulation outputs are deterministic for a given seed and configuration and are illustrative decision support, not a forecast guarantee.'
  ];

  return {
    config: effectiveConfig,
    probShortfallPct: Math.round((shortfallCount / iterations) * 1000) / 10,
    probReserveBreachPct: Math.round((reserveBreachCount / iterations) * 1000) / 10,
    expectedMinCashMinor: Math.round(minCashSum / iterations),
    p10MinCashMinor: percentile(sortedMinCash, 10),
    p50MinCashMinor: percentile(sortedMinCash, 50),
    p90MinCashMinor: percentile(sortedMinCash, 90),
    cvar10MinCashMinor: Math.round(cvarSum / cvarTailCount),
    p10EndCashMinor: percentile(sortedEndCash, 10),
    p50EndCashMinor: percentile(sortedEndCash, 50),
    p90EndCashMinor: percentile(sortedEndCash, 90),
    fanChartSeries,
    limitations
  };
}
