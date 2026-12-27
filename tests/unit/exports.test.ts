import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { createPrimaryCaseStudyPlan } from '../../src/data/templates';
import { evaluateSeasonPlan } from '../../src/engine/ledger';
import type { CalculatedRecommendation, FinancialRiskItem } from '../../src/engine/types';
import { generatePlanCsv } from '../../src/exports/csvExport';
import { buildExcelWorkbook, exportPlanToXlsxBuffer } from '../../src/exports/excelExport';
import { buildFinancialReportPdf, exportPlanToPdfBytes } from '../../src/exports/pdfExport';

const risks: FinancialRiskItem[] = [
  {
    id: 'r1',
    code: 'CASH_SHORTFALL',
    title: 'Midseason cash shortfall',
    severity: 'critical',
    metricValue: '-INR 41,300.00',
    thresholdValue: '>= INR 0',
    description: 'Cash breaches zero before Sponsor Tranche 2 lands.',
    affectedDates: '2026-06-18'
  }
];

const recommendations: CalculatedRecommendation[] = [
  {
    id: 'rec1',
    riskCode: 'CASH_SHORTFALL',
    title: 'Accelerate sponsor tranche 2',
    rationale: 'Shifting receipts earlier removes the trough breach.',
    impactSummary: 'Eliminates the shortfall.',
    deltaMinCashMinor: 32000000,
    deltaSeasonEndCashMinor: 0,
    deltaOperatingProfitMinor: 0,
    eliminatesShortfall: true
  }
];

function setup() {
  const plan = createPrimaryCaseStudyPlan();
  const evaluation = evaluateSeasonPlan(plan);
  return { plan, evaluation };
}

describe('case study reconciliation sanity', () => {
  it('engine reproduces the documented -41,300 trough', () => {
    const { evaluation } = setup();
    expect(evaluation.minimumCashBalanceMinor).toBe(-4_130_000);
    expect(evaluation.minimumCashDate).toBe('2026-06-18');
    expect(evaluation.operatingProfitMinor).toBe(13_170_000);
  });
});

describe('CSV export', () => {
  it('contains all four sections with CRLF line endings', () => {
    const { plan, evaluation } = setup();
    const csv = generatePlanCsv(plan, evaluation);
    expect(csv).toContain('Executive Summary KPIs');
    expect(csv).toContain('Budget Category Breakdown');
    expect(csv).toContain('Revenue & Funding Schedule');
    expect(csv).toContain('Date-Aware Cash-Flow Ledger');
    expect(csv).toContain('\r\n');
    expect(csv).toContain('-41300.00');
  });

  it('escapes commas and doubles embedded quotes (RFC 4180)', () => {
    const { plan, evaluation } = setup();
    plan.name = 'Team "Apex", Season 2026';
    const csv = generatePlanCsv(plan, evaluation);
    expect(csv).toContain('"Team ""Apex"", Season 2026"');
  });
});

describe('Excel export', () => {
  it('builds the six worksheets with anchored assumption inputs', async () => {
    const { plan, evaluation } = setup();
    const wb = await buildExcelWorkbook(plan, evaluation, risks, recommendations);
    expect(wb.worksheets.map((w) => w.name)).toEqual([
      'Assumptions',
      'Executive Summary',
      'Budget_Model',
      'Revenue_Schedule',
      'Cash_Flow_Ledger',
      'Risks_&_Sources'
    ]);
    const assumptions = wb.getWorksheet('Assumptions')!;
    expect(assumptions.getCell('B4').value).toBe(120000);
    expect(assumptions.getCell('B5').value).toBe(plan.assumptions.contingencyReserveTargetMinor / 100);
    const font = assumptions.getCell('B4').font as ExcelJS.Font;
    expect(font.color?.argb).toMatch(/0000FF$/);
    expect(assumptions.getCell('A17').value).toBe('FX Rates');
  });

  it('wires live formulas across model sheets', async () => {
    const { plan, evaluation } = setup();
    const wb = await buildExcelWorkbook(plan, evaluation, risks, recommendations);
    const budget = wb.getWorksheet('Budget_Model')!;
    let tyreFormula = '';
    let budgetTotalFormula = '';
    budget.eachRow((row) => {
      const a = String(row.getCell(1).value ?? '');
      const e = row.getCell(5).value as unknown as { formula?: string };
      const d = row.getCell(4).value as unknown as { formula?: string };
      if (a.includes('Tyre') && d?.formula) tyreFormula = d.formula;
      if (a === 'TOTAL' && e?.formula) budgetTotalFormula = e.formula;
    });
    expect(tyreFormula).toContain('Assumptions!B6');
    expect(budgetTotalFormula).toContain('SUM(');

    const revenue = wb.getWorksheet('Revenue_Schedule')!;
    const outstanding = revenue.getCell('I2').value as unknown as { formula?: string };
    const riskAdjusted = revenue.getCell('K2').value as unknown as { formula?: string };
    expect(outstanding.formula).toBe('G2-H2');
    expect(riskAdjusted.formula).toContain('H2+I2*J2');

    const ledger = wb.getWorksheet('Cash_Flow_Ledger')!;
    const f2 = ledger.getCell('F2').value as unknown as { formula?: string };
    const f3 = ledger.getCell('F3').value as unknown as { formula?: string };
    expect(f2.formula).toBe('Assumptions!B4+D2-E2');
    expect(f3.formula).toBe('F2+D3-E3');

    const summary = wb.getWorksheet('Executive Summary')!;
    const formulas: string[] = [];
    summary.eachRow((row) => {
      row.eachCell((cell) => {
        const v = cell.value as unknown as { formula?: string };
        if (v && typeof v === 'object' && v.formula) formulas.push(v.formula);
      });
    });
    const joined = formulas.join('\n');
    expect(joined).toContain('SUM(Budget_Model!');
    expect(joined).toContain('SUM(Revenue_Schedule!');
    expect(joined).toContain('MIN(Cash_Flow_Ledger!');
    expect(joined).toContain('ABS(');
    expect(joined).toContain('Assumptions!B4');
  });

  it('exports a genuine xlsx byte buffer', async () => {
    const { plan, evaluation } = setup();
    const bytes = await exportPlanToXlsxBuffer(plan, evaluation, risks, recommendations);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes[0]).toBe(0x50); // 'P'
    expect(bytes[1]).toBe(0x4b); // 'K'
    expect(bytes.length).toBeGreaterThan(5000);
  });
});

describe('PDF export', () => {
  it('builds a multi-byte PDF document', () => {
    const { plan, evaluation } = setup();
    const doc = buildFinancialReportPdf(plan, evaluation, risks, recommendations);
    const bytes = exportPlanToPdfBytes(plan, evaluation, risks, recommendations);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!, bytes[4]!)).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(5000);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(3);
  });
});
