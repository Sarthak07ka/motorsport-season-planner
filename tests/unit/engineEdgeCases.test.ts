import { describe, expect, it } from 'vitest';
import { createPrimaryCaseStudyPlan, createFormula4EuropeTemplate } from '../../src/data/templates';
import { evaluateSeasonPlan } from '../../src/engine/ledger';
import { analyzeFinancialRisks } from '../../src/engine/risk';
import { convertMinorToBase, scaleMinorByPct, toMinor, formatMoney } from '../../src/engine/money';
import { validateSeasonPlan } from '../../src/engine/validation';

describe('Financial Engine Precision, Accounting Rules & Edge Cases', () => {
  it('avoids floating-point monetary drift via integer minor-unit math', () => {
    expect(toMinor(0.1) + toMinor(0.2)).toBe(30);
    expect(scaleMinorByPct(toMinor(145_000), 115)).toBe(toMinor(166_750));
    expect(formatMoney(toMinor(-41_300), 'INR')).toBe('-₹41,300');
  });

  it('handles zero revenue cleanly without division-by-zero or NaN', () => {
    const plan = createPrimaryCaseStudyPlan();
    plan.fundingSources = [];
    const evalRes = evaluateSeasonPlan(plan);

    expect(Number.isFinite(evalRes.minimumCashBalanceMinor)).toBe(true);
    expect(evalRes.totalCashReceiptsMinor).toBe(0);
    expect(evalRes.funding.largestSponsorSharePct).toBe(0);
    expect(evalRes.validationIssues.some((i) => i.id === 'val-zero-revenue')).toBe(true);
    expect(evalRes.minimumCashBalanceMinor).toBe(
      evalRes.openingCashMinor - evalRes.totalCashPaymentsMinor
    );
  });

  it('handles negative opening cash balances and calculates runway = 0 days', () => {
    const plan = createPrimaryCaseStudyPlan();
    plan.assumptions.openingCashMinor = toMinor(-15_000);
    const evalRes = evaluateSeasonPlan(plan);

    expect(evalRes.dateOfFirstShortfall).toBe(plan.assumptions.asOfDate);
    expect(evalRes.financialRunwayDays).toBe(0);
    expect(evalRes.solventFullSeason).toBe(false);
  });

  it('retains only non-refundable sunk portion when an event is cancelled', () => {
    const plan = createPrimaryCaseStudyPlan();
    const baseEval = evaluateSeasonPlan(plan);

    // Cancel Round 3 (normally ₹1,45,000; non-refundable portions across its 6 items)
    const cancelledPlan = createPrimaryCaseStudyPlan();
    cancelledPlan.events = cancelledPlan.events.map((e) =>
      e.id === 'evt-r3' ? { ...e, cancelled: true } : e
    );
    const cancelEval = evaluateSeasonPlan(cancelledPlan);

    // Sunk portion of Round 3:
    // Entry 30k*80%=24k + Tyres 44k*40%=17.6k + Freight 22k*35%=7.7k + Fuel 16k*10%=1.6k + Travel 12k*25%=3k + Crew 21k*20%=4.2k = ₹58,100
    // Savings = 1,45,000 - 58,100 = ₹86,900
    expect(baseEval.totalCashPaymentsMinor - cancelEval.totalCashPaymentsMinor).toBe(toMinor(86_900));
  });

  it('applies FX conversion & FX shock only to non-base currency transactions', () => {
    const f4 = createFormula4EuropeTemplate(); // EUR base, has USD sponsor
    const baseEval = evaluateSeasonPlan(f4);
    expect(baseEval.foreignCurrencyExposurePct).toBeGreaterThan(10);

    const shockedF4 = createFormula4EuropeTemplate();
    shockedF4.assumptions.fxShockPct = 15; // +15% USD appreciation vs EUR
    const shockedEval = evaluateSeasonPlan(shockedF4);

    expect(shockedEval.totalCashReceiptsMinor).toBeGreaterThan(baseEval.totalCashReceiptsMinor);
    // Base EUR expense should remain completely unchanged by FX shock
    expect(shockedEval.totalCashPaymentsMinor).toBe(baseEval.totalCashPaymentsMinor);
    expect(
      convertMinorToBase(toMinor(100), 'EUR', 'EUR', f4.fxRatesToBase, 25)
    ).toBe(toMinor(100));
  });

  it('detects invalid dates, negative amounts, duplicates, and extreme inputs safely', () => {
    const plan = createPrimaryCaseStudyPlan();
    plan.assumptions.asOfDate = '2026-02-31'; // invalid calendar date
    plan.expenses.push({ ...plan.expenses[0], id: 'exp-dup-tx' }); // duplicate transaction signature
    plan.expenses.push({
      id: 'exp-neg',
      name: 'Invalid Negative Item',
      category: 'custom',
      behavior: 'fixed',
      accountingClass: 'opex',
      amountMinor: -5000,
      currency: 'INR',
      dueDate: '2026-04-01',
      provenance: 'user_entered'
    });
    plan.expenses.push({
      id: 'exp-extreme',
      name: 'Extreme F1 Spec Chassis',
      category: 'car_acquisition_leasing',
      behavior: 'fixed',
      accountingClass: 'capex',
      amountMinor: 15_000_000_000,
      currency: 'INR',
      dueDate: '2026-04-01',
      provenance: 'user_entered'
    });

    const issues = validateSeasonPlan(plan);
    expect(issues.some((i) => i.id === 'val-asof-date')).toBe(true);
    expect(issues.some((i) => i.id.startsWith('val-dup-tx-exp'))).toBe(true);
    expect(issues.some((i) => i.id === 'val-neg-exp-exp-neg')).toBe(true);
    expect(issues.some((i) => i.id === 'val-extreme-exp-exp-extreme')).toBe(true);

    // Evaluation should still finish cleanly without throwing
    const evalRes = evaluateSeasonPlan(plan);
    expect(Number.isFinite(evalRes.totalSeasonBudgetMinor)).toBe(true);
  });

  it('never treats speculative uncontracted revenue as contracted cash', () => {
    const plan = createPrimaryCaseStudyPlan();
    plan.fundingSources.push({
      id: 'fund-speculative-mega',
      name: 'Uncontracted Speculative Title Deal',
      counterparty: 'TBD Brand',
      type: 'sponsorship',
      currency: 'INR',
      contractedAmountMinor: toMinor(500_000),
      receivedAmountMinor: 0,
      expectedDate: '2026-05-01',
      status: 'pledged_uncontracted',
      confidencePct: 40,
      isCommitted: false,
      provenance: 'user_entered'
    });

    plan.assumptions.cashRecognitionMode = 'contracted_only';
    const contractedEval = evaluateSeasonPlan(plan);
    expect(contractedEval.funding.contractedCommittedMinor).toBe(toMinor(1_400_000));
    expect(contractedEval.minimumCashBalanceMinor).toBe(toMinor(-41_300));
  });

  it('detects financial risks and computes counterfactual recommendations accurately', () => {
    const plan = createPrimaryCaseStudyPlan();
    const evalRes = evaluateSeasonPlan(plan);
    const { risks, recommendations } = analyzeFinancialRisks(plan, evalRes);

    expect(risks.some((r) => r.code === 'CASH_SHORTFALL')).toBe(true);
    expect(risks.some((r) => r.code === 'SPONSOR_CONCENTRATION')).toBe(true);
    expect(risks.some((r) => r.code === 'DELAYED_PAYMENTS')).toBe(true);

    const accelRec = recommendations.find((r) => r.id === 'rec-accelerate-sponsorship');
    expect(accelRec).toBeDefined();
    expect(accelRec?.eliminatesShortfall).toBe(true);
    expect(accelRec?.deltaMinCashMinor).toBeGreaterThan(toMinor(41_300));
  });
});
