import { describe, expect, it } from 'vitest';
import { createPrimaryCaseStudyPlan } from '../../src/data/templates';
import {
  buildDefaultMonteCarloConfig,
  mulberry32,
  runMonteCarloSimulation
} from '../../src/engine/montecarlo';

describe('Seeded Monte Carlo Engine', () => {
  it('produces bit-identical results for identical seed and config', () => {
    const plan = createPrimaryCaseStudyPlan();
    const cfg = { ...buildDefaultMonteCarloConfig(plan), seed: 1337, iterations: 400 };

    const run1 = runMonteCarloSimulation(plan, cfg);
    const run2 = runMonteCarloSimulation(plan, cfg);

    expect(run1.p10MinCashMinor).toBe(run2.p10MinCashMinor);
    expect(run1.p50MinCashMinor).toBe(run2.p50MinCashMinor);
    expect(run1.p90MinCashMinor).toBe(run2.p90MinCashMinor);
    expect(run1.cvar10MinCashMinor).toBe(run2.cvar10MinCashMinor);
    expect(run1.probShortfallPct).toBe(run2.probShortfallPct);
    expect(run1.fanChartSeries.length).toBeGreaterThan(5);
  });

  it('orders P10 <= P50 <= P90 across cash outcomes and includes limitations', () => {
    const plan = createPrimaryCaseStudyPlan();
    const cfg = { ...buildDefaultMonteCarloConfig(plan), seed: 42, iterations: 300 };
    const res = runMonteCarloSimulation(plan, cfg);

    expect(res.p10MinCashMinor).toBeLessThanOrEqual(res.p50MinCashMinor);
    expect(res.p50MinCashMinor).toBeLessThanOrEqual(res.p90MinCashMinor);
    expect(res.p10EndCashMinor).toBeLessThanOrEqual(res.p50EndCashMinor);
    expect(res.p50EndCashMinor).toBeLessThanOrEqual(res.p90EndCashMinor);
    expect(res.limitations.length).toBeGreaterThanOrEqual(4);
  });

  it('mulberry32 stays in [0, 1)', () => {
    const rand = mulberry32(99);
    for (let i = 0; i < 100; i++) {
      const val = rand();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
    }
  });
});
