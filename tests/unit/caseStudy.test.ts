import { describe, expect, it } from 'vitest';
import { createPrimaryCaseStudyPlan } from '../../src/data/templates';
import { evaluateSeasonPlan } from '../../src/engine/ledger';
import { toMinor } from '../../src/engine/money';

describe('Primary Illustrative Case Study (₹41,300 Midseason Liquidity Gap)', () => {
  it('reconciles exact -₹41,300 shortfall on 2026-06-18 while finishing positive', () => {
    const plan = createPrimaryCaseStudyPlan();
    const res = evaluateSeasonPlan(plan);

    // Exact cash-flow reconciliation in integer paise
    expect(res.openingCashMinor).toBe(toMinor(120_000));
    expect(res.totalCashReceiptsMinor).toBe(toMinor(1_440_000)); // 14,00,000 contracted + 40,000 risk-adjusted prize
    expect(res.totalCashPaymentsMinor).toBe(toMinor(1_338_300)); // 13,08,300 OpEx + 30,000 CapEx
    expect(res.projectedCapexMinor).toBe(toMinor(30_000));
    expect(res.projectedOpexMinor).toBe(toMinor(1_308_300));

    // Profitability vs Liquidity proof
    expect(res.operatingProfitMinor).toBe(toMinor(131_700));
    expect(res.projectedSeasonEndCashMinor).toBe(toMinor(221_700));

    // Exact mid-season liquidity trough: -₹41,300 on 2026-06-18 (first crossed < 0 on 2026-06-16)
    expect(res.minimumCashBalanceMinor).toBe(toMinor(-41_300));
    expect(res.peakFundingGapMinor).toBe(toMinor(41_300));
    expect(res.minimumCashDate).toBe('2026-06-18');
    expect(res.dateOfFirstShortfall).toBe('2026-06-16');
    expect(res.solventFullSeason).toBe(false);

    // Reserve-adjusted additional capital (₹50,000 target + ₹41,300 deficit)
    expect(res.reserveAdjustedMinCashMinor).toBe(toMinor(-91_300));
    expect(res.additionalCapitalRequiredMinor).toBe(toMinor(91_300));
  });

  it('reconciles even under strictly contracted-only funding mode', () => {
    const plan = createPrimaryCaseStudyPlan();
    plan.assumptions.cashRecognitionMode = 'contracted_only';
    const res = evaluateSeasonPlan(plan);

    expect(res.totalCashReceiptsMinor).toBe(toMinor(1_400_000));
    expect(res.operatingProfitMinor).toBe(toMinor(91_700));
    expect(res.projectedSeasonEndCashMinor).toBe(toMinor(181_700));
    expect(res.minimumCashBalanceMinor).toBe(toMinor(-41_300));
    expect(res.peakFundingGapMinor).toBe(toMinor(41_300));
  });

  it('eliminates the ₹41,300 shortfall when sponsor payment is moved forward by 35 days', () => {
    const plan = createPrimaryCaseStudyPlan();
    plan.assumptions.sponsorDelayDays = -35;
    const res = evaluateSeasonPlan(plan);

    expect(res.minimumCashBalanceMinor).toBeGreaterThan(0);
    expect(res.peakFundingGapMinor).toBe(0);
    expect(res.dateOfFirstShortfall).toBeNull();
    expect(res.solventFullSeason).toBe(true);
  });
});
