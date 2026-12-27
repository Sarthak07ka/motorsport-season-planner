import { describe, expect, it } from 'vitest';
import { createPrimaryCaseStudyPlan } from '../../src/data/templates';
import {
  SCENARIO_PRESETS,
  applyScenarioPreset,
  comparePlans,
  computeSensitivityTornado
} from '../../src/engine/scenarios';

describe('Scenario & Sensitivity Laboratory', () => {
  it('provides at least 13 distinct stress presets including all core motorsport shocks', () => {
    expect(SCENARIO_PRESETS.length).toBeGreaterThanOrEqual(13);
    const ids = new Set(SCENARIO_PRESETS.map((p) => p.id));
    expect(ids.has('base-case')).toBe(true);
    expect(ids.has('best-case')).toBe(true);
    expect(ids.has('worst-case')).toBe(true);
    expect(ids.has('sponsor-delay')).toBe(true);
    expect(ids.has('sponsor-withdrawal')).toBe(true);
    expect(ids.has('tyre-costs')).toBe(true);
    expect(ids.has('travel-freight')).toBe(true);
    expect(ids.has('accident-shock')).toBe(true);
    expect(ids.has('extra-testing')).toBe(true);
    expect(ids.has('prize-money-cut')).toBe(true);
    expect(ids.has('race-cancellation')).toBe(true);
    expect(ids.has('fx-shock')).toBe(true);
    expect(ids.has('engine-rebuild')).toBe(true);
  });

  it('applies presets immutably and produces coherent directional shifts', () => {
    const base = createPrimaryCaseStudyPlan();
    const best = applyScenarioPreset(base, 'best-case');
    const worst = applyScenarioPreset(base, 'worst-case');
    const comparison = comparePlans([
      { label: 'Base', plan: base },
      { label: 'Best', plan: best },
      { label: 'Worst', plan: worst }
    ]);

    const [b, be, w] = comparison;
    expect(be.minimumCashBalanceMinor).toBeGreaterThan(b.minimumCashBalanceMinor);
    expect(w.minimumCashBalanceMinor).toBeLessThan(b.minimumCashBalanceMinor);
    expect(w.totalBudgetMinor).toBeGreaterThan(b.totalBudgetMinor);
    expect(base.assumptions.tyreCostMultiplierPct).toBe(100); // input untouched
  });

  it('computes Tornado sensitivity bars ranked descending by liquidity swing', () => {
    const base = createPrimaryCaseStudyPlan();
    const bars = computeSensitivityTornado(base);

    expect(bars.length).toBe(7);
    for (let i = 1; i < bars.length; i++) {
      expect(bars[i - 1].liquiditySwingMinor).toBeGreaterThanOrEqual(bars[i].liquiditySwingMinor);
    }
    expect(bars[0].liquiditySwingMinor).toBeGreaterThan(0);
  });
});
