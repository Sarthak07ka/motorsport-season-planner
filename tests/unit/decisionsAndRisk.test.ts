import { describe, expect, it } from 'vitest';
import { createPrimaryCaseStudyPlan } from '../../src/data/templates';
import {
  applyOperationalDecision,
  buildDefaultDecisionConfig,
  previewOperationalDecision
} from '../../src/engine/decisions';
import { toMinor } from '../../src/engine/money';

describe('Operational Decision Simulator (Pre-Commit Counterfactuals)', () => {
  it('previews sponsor timing acceleration cleanly without mutating original plan', () => {
    const plan = createPrimaryCaseStudyPlan();
    const cfg = buildDefaultDecisionConfig(plan);
    cfg.sponsorTimingShiftDays = -35;

    const preview = previewOperationalDecision(plan, cfg);

    expect(preview.before.minimumCashBalanceMinor).toBe(toMinor(-41_300));
    expect(preview.after.minimumCashBalanceMinor).toBeGreaterThan(0);
    expect(preview.after.peakFundingGapMinor).toBe(0);
    expect(preview.deltaPeakGapMinor).toBe(toMinor(-41_300));
    expect(plan.assumptions.sponsorDelayDays).toBe(0); // original unmutated
  });

  it('models adding an engineer per race weekend and skipping a race accurately', () => {
    const plan = createPrimaryCaseStudyPlan();
    const cfg = buildDefaultDecisionConfig(plan);
    cfg.hireExtraEngineer = true;
    cfg.engineerPerEventCostMinor = toMinor(15_000); // 6 race weekends = +₹90,000

    const hiredPreview = previewOperationalDecision(plan, cfg);
    expect(hiredPreview.deltaTotalCostMinor).toBe(toMinor(90_000));
    expect(hiredPreview.deltaOperatingProfitMinor).toBe(toMinor(-90_000));

    // Skipping Round 3 removes Round 3 event costs (₹1,45,000 + ₹15,000 extra engineer)
    cfg.skipEventId = 'evt-r3';
    const skipModified = applyOperationalDecision(plan, cfg);
    expect(skipModified.events.find((e) => e.id === 'evt-r3')?.included).toBe(false);
  });

  it('does not double-count extra race costs or inflate operating profit on contingency injection', () => {
    const plan = createPrimaryCaseStudyPlan();
    const cfg = buildDefaultDecisionConfig(plan);
    cfg.addExtraRace = true;
    cfg.contingencyInjectionMinor = toMinor(100_000);

    const preview = previewOperationalDecision(plan, cfg);
    // Standard race weekend cost in INR case study is ₹1,45,000 (not 2x = ₹2,90,000)
    expect(preview.deltaTotalCostMinor).toBe(toMinor(145_000));
    // Contingency financing injection preserves liquidity without inflating Operating Surplus
    expect(preview.deltaOperatingProfitMinor).toBe(toMinor(-145_000));
  });
});
