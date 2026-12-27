import type {
  MonteCarloConfig,
  MonteCarloResult,
  MonteCarloSeriesPoint,
  SeasonPlan,
  SpearmanSensitivityDriver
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
  sponsorDefaultProbabilityPct: 8,
  enableImanConover: true,
  enableInsurancePolicy: false,
  insuranceExcessMinor: 0,
  insuranceSumInsuredMinor: 0,
  insurancePartsSharePct: 60,
  insuranceLabourCapPctOfParts: 50,
  insuranceClaimLagDays: 35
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
    crashCostMaxMinor,
    insuranceExcessMinor: Math.round(crashCostMeanMinor * 0.8),
    insuranceSumInsuredMinor: Math.round(crashCostMaxMinor * 2.5)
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
    ),
    enableImanConover: config.enableImanConover ?? true,
    enableInsurancePolicy: config.enableInsurancePolicy ?? false,
    insuranceExcessMinor: clampFinite(config.insuranceExcessMinor ?? 0, 0, 1e12, 0),
    insuranceSumInsuredMinor: clampFinite(config.insuranceSumInsuredMinor ?? 0, 0, 1e12, 0),
    insurancePartsSharePct: clampFinite(config.insurancePartsSharePct ?? 60, 0, 100, 60),
    insuranceLabourCapPctOfParts: clampFinite(
      config.insuranceLabourCapPctOfParts ?? 50,
      0,
      200,
      50
    ),
    insuranceClaimLagDays: clampFinite(config.insuranceClaimLagDays ?? 35, 0, 180, 35)
  };
}

/**
 * Gullwing Racing Track Insurance policy mechanics (SRC-10):
 * - Separates Parts vs Labour by partsSharePct
 * - Caps eligible labour at labourCapPctOfParts (standard 50%) of Parts cost
 * - Caps eligible repair at sumInsuredMinor (when > 0)
 * - Deducts per-claim excessMinor
 */
export function computeGullwingClaimMinor(
  grossCrashMinor: number,
  options: {
    excessMinor: number;
    sumInsuredMinor: number;
    partsSharePct: number;
    labourCapPctOfParts: number;
  }
): { outOfPocketMinor: number; reimbursementMinor: number } {
  const gross = Math.max(0, Math.round(grossCrashMinor));
  if (gross === 0) return { outOfPocketMinor: 0, reimbursementMinor: 0 };

  const partsMinor = scaleMinorByPct(gross, options.partsSharePct);
  const labourMinor = Math.max(0, gross - partsMinor);
  const maxEligibleLabourMinor = scaleMinorByPct(partsMinor, options.labourCapPctOfParts);
  const cappedLabourMinor = Math.min(labourMinor, maxEligibleLabourMinor);
  let eligibleRepairMinor = partsMinor + cappedLabourMinor;
  if (options.sumInsuredMinor > 0) {
    eligibleRepairMinor = Math.min(eligibleRepairMinor, Math.round(options.sumInsuredMinor));
  }
  const reimbursementMinor = Math.max(0, eligibleRepairMinor - Math.round(options.excessMinor));
  return {
    outOfPocketMinor: gross - reimbursementMinor,
    reimbursementMinor
  };
}

/** Acklam's rational approximation for standard normal inverse CDF. */
function normInv(p: number): number {
  const safeP = Math.min(1 - 1e-12, Math.max(1e-12, p));
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416
  ];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (safeP < pLow) {
    const q = Math.sqrt(-2 * Math.log(safeP));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (safeP <= pHigh) {
    const q = safeP - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - safeP));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/** Generate N x 4 rank-correlated uniforms in (0, 1) using Iman-Conover (1982). */
function generateImanConoverFactors(
  n: number,
  rand: () => number,
  corrMatrix: number[][]
): [number[], number[], number[], number[]] {
  const k = 4;
  // Cholesky L of target rank correlation matrix
  const L = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = corrMatrix[i][j];
      for (let p = 0; p < j; p++) sum -= L[i][p] * L[j][p];
      L[i][j] = i === j ? Math.sqrt(Math.max(1e-9, sum)) : sum / Math.max(1e-9, L[j][j]);
    }
  }

  // Generate van der Waerden scores via stratified LHS permutation
  const rawCols: number[][] = [];
  for (let c = 0; c < k; c++) {
    const col = new Array<number>(n);
    for (let i = 0; i < n; i++) col[i] = normInv((i + rand()) / n);
    // Fisher-Yates shuffle
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = col[i];
      col[i] = col[j];
      col[j] = tmp;
    }
    rawCols.push(col);
  }

  // Correlated scores S = Z * L^T -> map ranks to LHS quantile uniforms
  const outCols: number[][] = Array.from({ length: k }, () => new Array<number>(n));
  for (let c = 0; c < k; c++) {
    const scores = new Array<number>(n);
    for (let r = 0; r < n; r++) {
      let val = 0;
      for (let j = 0; j < k; j++) val += rawCols[j][r] * L[c][j];
      scores[r] = val;
    }
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => scores[a] - scores[b]);
    for (let rank = 0; rank < n; rank++) {
      outCols[c][order[rank]] = (rank + 0.5) / n;
    }
  }
  return [outCols[0], outCols[1], outCols[2], outCols[3]];
}

export function computeVarCvarMinor(valuesMinor: number[], alpha = 0.95): [number, number] {
  if (valuesMinor.length === 0) return [0, 0];
  const sorted = valuesMinor.slice().sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(alpha * sorted.length)));
  const varVal = sorted[idx];
  const tail = sorted.filter((v) => v >= varVal);
  const sum = tail.reduce((a, b) => a + b, 0);
  const cvarVal = tail.length > 0 ? Math.round(sum / tail.length) : varVal;
  return [varVal, Math.max(varVal, cvarVal)];
}

export function computeWilsonCi95Pct(count: number, total: number): [number, number] {
  if (total <= 0) return [0, 0];
  const z = 1.959964;
  const p = count / total;
  const z2 = z * z;
  const denom = 1 + z2 / total;
  const center = (p + z2 / (2 * total)) / denom;
  const half = (z * Math.sqrt((p * (1 - p) + z2 / (4 * total)) / total)) / denom;
  return [
    Number((Math.max(0, center - half) * 100).toFixed(1)),
    Number((Math.min(1, center + half) * 100).toFixed(1))
  ];
}

function rankArray(arr: number[]): number[] {
  const n = arr.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => arr[a] - arr[b]);
  const ranks = new Array<number>(n);
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && arr[order[j + 1]] === arr[order[i]]) j++;
    const avgRank = (i + j) / 2 + 1;
    for (let m = i; m <= j; m++) ranks[order[m]] = avgRank;
    i = j + 1;
  }
  return ranks;
}

export function computeSpearmanRankCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n < 3 || y.length !== n) return 0;
  const rx = rankArray(x);
  const ry = rankArray(y);
  let mx = 0;
  let my = 0;
  for (let i = 0; i < n; i++) {
    mx += rx[i];
    my += ry[i];
  }
  mx /= n;
  my /= n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const vx = rx[i] - mx;
    const vy = ry[i] - my;
    num += vx * vy;
    dx += vx * vx;
    dy += vy * vy;
  }
  const denom = Math.sqrt(dx * dy);
  return denom > 1e-12 ? Number((num / denom).toFixed(3)) : 0;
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

function sampleTriangularFromU(min: number, mode: number, max: number, u: number): number {
  if (max <= min) return min;
  const safeMode = Math.min(max, Math.max(min, mode));
  const clampedU = Math.min(1 - 1e-12, Math.max(1e-12, u));
  const c = (safeMode - min) / (max - min);
  if (clampedU < c) {
    return min + Math.sqrt(clampedU * (max - min) * (safeMode - min));
  }
  return max - Math.sqrt((1 - clampedU) * (max - min) * (max - safeMode));
}

function sampleSymmetricMultiplierPct(
  volatilityPct: number,
  rand: () => number,
  correlatedU?: number
): number {
  const vol = Math.max(0, Math.min(100, volatilityPct));
  if (vol === 0) return 100;
  if (correlatedU !== undefined) {
    return sampleTriangularFromU(100 - vol, 100, 100 + vol, correlatedU);
  }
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
  const crashOutOfPocketRuns = new Array<number>(iterations).fill(0);
  const tyreMultRuns = new Array<number>(iterations).fill(100);
  const travelMultRuns = new Array<number>(iterations).fill(100);
  const delayDaysRuns = new Array<number>(iterations).fill(0);
  const sponsorLossRuns = new Array<number>(iterations).fill(0);

  const rand = mulberry32(effectiveConfig.seed);
  const useCorrelated = effectiveConfig.enableImanConover !== false;
  const [uCrashFactor, uTravelFactor, uDelayFactor, uTyreFactor] = useCorrelated
    ? generateImanConoverFactors(iterations, rand, [
        [1.0, 0.25, 0.20, 0.15],
        [0.25, 1.0, 0.15, 0.35],
        [0.20, 0.15, 1.0, 0.10],
        [0.15, 0.35, 0.10, 1.0]
      ])
    : [[], [], [], []];

  const claimLagDays = Math.round(effectiveConfig.insuranceClaimLagDays ?? 35);
  const insuranceOpts = {
    excessMinor: Math.round(effectiveConfig.insuranceExcessMinor ?? 0),
    sumInsuredMinor: Math.round(effectiveConfig.insuranceSumInsuredMinor ?? 0),
    partsSharePct: effectiveConfig.insurancePartsSharePct ?? 60,
    labourCapPctOfParts: effectiveConfig.insuranceLabourCapPctOfParts ?? 50
  };

  for (let iter = 0; iter < iterations; iter++) {
    // 1) Cost drift: triangular around 100% with symmetric +/- volatility bounds (Iman-Conover coupled).
    const tyreMultiplierPct = sampleSymmetricMultiplierPct(
      effectiveConfig.tyreVolatilityPct,
      rand,
      useCorrelated ? uTyreFactor[iter] : undefined
    );
    const travelMultiplierPct = sampleSymmetricMultiplierPct(
      effectiveConfig.travelVolatilityPct,
      rand,
      useCorrelated ? uTravelFactor[iter] : undefined
    );
    tyreMultRuns[iter] = tyreMultiplierPct;
    travelMultRuns[iter] = travelMultiplierPct;

    // 2) Crash damage events: scaled by correlated crash environment factor around mean probability
    const crashEnvScale = useCorrelated ? 0.65 + 0.7 * uCrashFactor[iter] : 1.0;
    const crashEntries: Array<{ date: string; direction: 'inflow' | 'outflow'; amountMinor: number }> = [];
    let iterCrashOopMinor = 0;

    for (let rIdx = 0; rIdx < crashDates.length; rIdx++) {
      const date = crashDates[rIdx];
      const riskMult = activeRaceWeekends[rIdx]?.crashRiskMultiplier ?? 1.0;
      const roundProbPct = Math.min(100, effectiveConfig.crashProbabilityPerRoundPct * riskMult * crashEnvScale);

      if (drawBernoulli(roundProbPct, rand)) {
        const grossMinor = sampleCrashCostMinor(
          effectiveConfig.crashCostMeanMinor,
          effectiveConfig.crashCostMaxMinor,
          rand
        );
        if (grossMinor > 0) {
          crashEntries.push({ date, direction: 'outflow', amountMinor: grossMinor });
          if (effectiveConfig.enableInsurancePolicy) {
            const claim = computeGullwingClaimMinor(grossMinor, insuranceOpts);
            iterCrashOopMinor += claim.outOfPocketMinor;
            if (claim.reimbursementMinor > 0) {
              crashEntries.push({
                date: addDaysIso(date, claimLagDays),
                direction: 'inflow',
                amountMinor: claim.reimbursementMinor
              });
            }
          } else {
            iterCrashOopMinor += grossMinor;
          }
        }
      }
    }
    crashOutOfPocketRuns[iter] = iterCrashOopMinor;

    // 3) Macro sponsor timing jitter draw per run (normal, clamped to +/-3 sigma, Iman-Conover coupled).
    let sponsorShiftDays = 0;
    if (effectiveConfig.sponsorDelayStdDays > 0) {
      const zRaw = useCorrelated ? normInv(uDelayFactor[iter]) : sampleStandardNormal(rand);
      const z = Math.max(-3, Math.min(3, zRaw));
      sponsorShiftDays = Math.round(z * effectiveConfig.sponsorDelayStdDays);
    }
    delayDaysRuns[iter] = sponsorShiftDays;

    // 4) Sponsor tranche default draws (Bernoulli on each unpaid, non-received tranche).
    const sponsorDefaultFlags = new Array<boolean>(unpaidSponsorIndices.length);
    for (let s = 0; s < unpaidSponsorIndices.length; s++) {
      sponsorDefaultFlags[s] = drawBernoulli(effectiveConfig.sponsorDefaultProbabilityPct, rand);
    }

    const adjusted: SimEntry[] = [];
    let iterSponsorLossMinor = 0;

    for (let i = 0; i < baseEntries.length; i++) {
      const entry = baseEntries[i];

      if (entry.isUnpaidSponsor) {
        const slot = sponsorSlotByBaseIndex.get(i) ?? -1;
        if (slot >= 0 && sponsorDefaultFlags[slot]) {
          iterSponsorLossMinor += entry.amountMinor;
          continue;
        }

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
    sponsorLossRuns[iter] = iterSponsorLossMinor;

    for (let c = 0; c < crashEntries.length; c++) {
      adjusted.push({
        id: `mc-crash-${iter}-${c}`,
        date: crashEntries[c].date,
        direction: crashEntries[c].direction,
        amountMinor: crashEntries[c].amountMinor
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

  const fundingGapRuns = minCashRuns.map((v) => Math.max(0, -v));
  const [var95GapMinor, cvar95GapMinor] = computeVarCvarMinor(fundingGapRuns, 0.95);
  const probShortfallCi95 = computeWilsonCi95Pct(shortfallCount, iterations);

  const negMinCashRuns = minCashRuns.map((v) => -v);
  const spearmanSensitivities: SpearmanSensitivityDriver[] = [
    {
      driver: 'Accident Damage (Out-of-Pocket)',
      correlation: computeSpearmanRankCorrelation(crashOutOfPocketRuns, negMinCashRuns)
    },
    {
      driver: 'Sponsor Payment Delay',
      correlation: computeSpearmanRankCorrelation(delayDaysRuns, negMinCashRuns)
    },
    {
      driver: 'Sponsor Default / Withdrawal',
      correlation: computeSpearmanRankCorrelation(sponsorLossRuns, negMinCashRuns)
    },
    {
      driver: 'Travel & Freight Drift',
      correlation: computeSpearmanRankCorrelation(travelMultRuns, negMinCashRuns)
    },
    {
      driver: 'Tyre Allocation Drift',
      correlation: computeSpearmanRankCorrelation(tyreMultRuns, negMinCashRuns)
    }
  ].sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation));

  const limitations: string[] = [
    useCorrelated
      ? 'Joint shock dependencies (Crash Environment, Travel/Freight, Sponsor Payment Delay, Tyre Drift) are induced via Iman-Conover (1982) Cholesky rank-correlation without imposing Gaussian marginals; catastrophic black-swan multi-car write-offs remain tail-truncated.'
      : 'Shock draws are sampled independently without rank correlation.',
    effectiveConfig.enableInsurancePolicy
      ? `Track insurance models Gullwing policy mechanics (${effectiveConfig.insurancePartsSharePct ?? 60}% parts share, ${effectiveConfig.insuranceLabourCapPctOfParts ?? 50}% labour cap of parts, deductible excess, and ${claimLagDays}-day settlement lag that still requires upfront cash liquidity).`
      : 'Crash damage assumes full self-insured out-of-pocket cash payment on the race weekend unless track insurance policy recovery is toggled on.',
    'Coherent CVaR95 quantifies the conditional expected peak funding gap across the worst 5% of scenarios alongside exact 95% Wilson confidence bounds on insolvency frequency.',
    'Correlated championship-wide race cancellations, weather washouts and undisclosed credit covenants are excluded from simulation bounds.',
    'Simulation outputs are deterministic for a given seed and configuration and represent quantitative decision support, not a forecast guarantee.'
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
    limitations,
    var95GapMinor,
    cvar95GapMinor,
    probShortfallCi95,
    spearmanSensitivities
  };
}
