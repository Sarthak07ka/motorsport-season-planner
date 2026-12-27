import { describe, expect, it } from 'vitest';
import { evaluateSeasonPlan, computeHhi } from '../../src/engine/ledger';
import { analyzeFinancialRisks } from '../../src/engine/risk';
import {
  buildDefaultMonteCarloConfig,
  computeGullwingClaimMinor,
  computeSpearmanRankCorrelation,
  computeVarCvarMinor,
  computeWilsonCi95Pct,
  runMonteCarloSimulation
} from '../../src/engine/montecarlo';
import {
  applyRobustOptimizationToPlan,
  buildDefaultOptimizerParams,
  computeBertsimasSimShockMinor,
  optimizeCalendarRobustMilp
} from '../../src/engine/optimizer';
import { ALL_SAMPLE_TEMPLATES } from '../../src/data/templates';
import { CHAMPIONSHIP_BENCHMARKS, SOURCE_REGISTRY } from '../../src/data/sourceRegistry';

describe('Scientific Extensions: Bertsimas-Sim MILP, Iman-Conover, Gullwing & HHI', () => {
  it('verifies Bertsimas-Sim (2004) monotonicity in Gamma and exact worst-case shock math', () => {
    const plan = ALL_SAMPLE_TEMPLATES[0];
    const shockSum = computeBertsimasSimShockMinor([1000, 5000, 3000], 1.5);
    // Top 1 full (5000) + 0.5 * 3000 = 6500
    expect(shockSum).toBe(6500);

    const defaults = buildDefaultOptimizerParams(plan);
    const optG0 = optimizeCalendarRobustMilp(plan, { ...defaults, gamma: 0 });
    const optG2 = optimizeCalendarRobustMilp(plan, { ...defaults, gamma: 2 });
    const optG5 = optimizeCalendarRobustMilp(plan, { ...defaults, gamma: 5 });

    expect(optG0.status).toBe('optimal');
    expect(optG2.status).toBe('optimal');
    expect(optG5.status).toBe('optimal');
    expect(optG0.isGloballyOptimal).toBe(true);
    expect(optG0.objectiveValue).toBeGreaterThanOrEqual(optG2.objectiveValue);
    expect(optG2.objectiveValue).toBeGreaterThanOrEqual(optG5.objectiveValue);
    expect(optG2.robustWorstCaseCostMinor).toBeGreaterThanOrEqual(optG2.totalNominalCostMinor);

    const prunedPlan = applyRobustOptimizationToPlan(plan, optG2);
    const evalOriginal = evaluateSeasonPlan(plan);
    const evalPruned = evaluateSeasonPlan(prunedPlan);
    expect(evalPruned.totalSeasonBudgetMinor).toBeLessThanOrEqual(evalOriginal.totalSeasonBudgetMinor);
  });

  it('verifies Gullwing insurance 50% labour cap & excess formula (SRC-09)', () => {
    // €50,000 gross = 5,000,000 cents; 60% parts = 3,000,000; 40% labour = 2,000,000
    // Labour cap = 50% of parts = 1,500,000 => eligible = 4,500,000
    // Less excess €10,000 (1,000,000) => reimbursement = 3,500,000; OOP = 1,500,000
    const res = computeGullwingClaimMinor(5_000_000, {
      partsSharePct: 60,
      labourCapPctOfParts: 50,
      excessMinor: 1_000_000,
      sumInsuredMinor: 10_000_000
    });
    expect(res.reimbursementMinor).toBe(3_500_000);
    expect(res.outOfPocketMinor).toBe(1_500_000);
  });

  it('enforces Coherent Risk Axiom CVaR95 >= VaR95, Wilson 95% CI bounds, and Spearman sensitivity', () => {
    const losses = [0, 0, 1000, 5000, 10000, 25000, 80000, 120000, 150000, 200000];
    const [var95, cvar95] = computeVarCvarMinor(losses, 0.95);
    expect(cvar95).toBeGreaterThanOrEqual(var95);

    const [lo, hi] = computeWilsonCi95Pct(125, 1000);
    expect(lo).toBeLessThanOrEqual(12.5);
    expect(hi).toBeGreaterThanOrEqual(12.5);

    const rho = computeSpearmanRankCorrelation([1, 2, 3, 4, 5], [10, 20, 30, 40, 50]);
    expect(rho).toBe(1);

    const plan = ALL_SAMPLE_TEMPLATES[5]; // Italian F4 2026
    const cfg = {
      ...buildDefaultMonteCarloConfig(plan),
      iterations: 300,
      seed: 2026,
      enableImanConover: true,
      enableInsurancePolicy: true
    };
    const mc1 = runMonteCarloSimulation(plan, cfg);
    const mc2 = runMonteCarloSimulation(plan, cfg);
    expect(mc1.cvar95GapMinor).toBe(mc2.cvar95GapMinor);
    expect(mc1.cvar95GapMinor!).toBeGreaterThanOrEqual(mc1.var95GapMinor!);
    expect(mc1.probShortfallCi95![0]).toBeLessThanOrEqual(mc1.probShortfallPct);
    expect(mc1.probShortfallCi95![1]).toBeGreaterThanOrEqual(mc1.probShortfallPct);
    expect(mc1.spearmanSensitivities!.length).toBeGreaterThan(0);
  });

  it('computes Rhoades (1993) HHI (0–10,000) and surfaces HHI alerts', () => {
    expect(computeHhi([100_000])).toBe(10000);
    expect(computeHhi([25, 25, 25, 25])).toBe(2500);

    const plan = ALL_SAMPLE_TEMPLATES[0];
    const evalRes = evaluateSeasonPlan(plan);
    expect(evalRes.funding.hhiConcentration).toBeGreaterThan(2500);
    const { risks } = analyzeFinancialRisks(plan, evalRes);
    const conc = risks.find((r) => r.code === 'SPONSOR_CONCENTRATION');
    expect(conc?.metricValue).toContain('HHI');
  });

  it('reconciles cash conservation across all 7 templates including Italian F4 2026 & GTWC GT3 2026', () => {
    expect(ALL_SAMPLE_TEMPLATES.length).toBe(7);
    expect(CHAMPIONSHIP_BENCHMARKS.length).toBe(10);
    expect(SOURCE_REGISTRY.length).toBeGreaterThanOrEqual(30); // 14 series benchmarks + SRC-01..SRC-16

    for (const tpl of ALL_SAMPLE_TEMPLATES) {
      const ev = evaluateSeasonPlan(tpl);
      expect(ev.openingCashMinor + ev.totalCashReceiptsMinor - ev.totalCashPaymentsMinor).toBe(
        ev.projectedSeasonEndCashMinor
      );
      expect(ev.totalSeasonBudgetMinor).toBe(ev.projectedOpexMinor + ev.projectedCapexMinor);
    }

    // Verify Italian F4 2026 displays profitable OpEx economics while GTWC GT3 validates FX exposure
    const itF4 = evaluateSeasonPlan(ALL_SAMPLE_TEMPLATES.find((t) => t.id === 'template-italian-f4-2026')!);
    expect(itF4.operatingProfitMinor).toBeGreaterThan(0);

    const gtwc = evaluateSeasonPlan(ALL_SAMPLE_TEMPLATES.find((t) => t.id === 'template-gtwc-endurance-2026')!);
    expect(gtwc.foreignCurrencyExposurePct).toBeGreaterThan(20);
  });
});
