import ExcelJS from 'exceljs';
import type {
  CalculatedRecommendation,
  CurrencyCode,
  FinancialEvaluation,
  FinancialRiskItem,
  SeasonPlan
} from '../engine/types';
import { CURRENCY_META, FUNDING_TYPE_LABELS, convertMinorToBase, toMajor } from '../engine/money';
import { SOURCE_REGISTRY } from '../data/sourceRegistry';

/**
 * Workbook model (all amounts in MAJOR units of the plan base currency):
 * - Assumptions: editable blue input cells. Opening Cash lives in B4 and
 *   Reserve Target in B5 by design (referenced by the other sheets).
 * - Budget_Model: engine-expanded category totals (split OpEx/CapEx) with a
 *   live multiplier formula per row driven by Assumptions.
 * - Revenue_Schedule: base-currency converted funding slices with live
 *   Outstanding and Risk-Adjusted formulas.
 * - Cash_Flow_Ledger: chronological ledger with a live running-balance
 *   formula seeded from Assumptions!B4.
 * - Executive Summary: live roll-up formulas over the three model sheets.
 * - Risks_&_Sources: risk register, engine recommendations, source registry.
 */

const MONEY_FMT = '#,##0.00;[Red]-#,##0.00';
const PCT_POINTS_FMT = '#,##0.0"%"';
const INTEGER_PCT_FMT = '#,##0"%"';
const MULTIPLIER_FMT = '0.00"x"';

const HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1F3864' }
};
const HEADER_FONT: Partial<ExcelJS.Font> = {
  name: 'Calibri',
  size: 11,
  bold: true,
  color: { argb: 'FFFFFFFF' }
};
const TITLE_FONT: Partial<ExcelJS.Font> = {
  name: 'Calibri',
  size: 14,
  bold: true,
  color: { argb: 'FF1F3864' }
};
const SECTION_FONT: Partial<ExcelJS.Font> = {
  name: 'Calibri',
  size: 12,
  bold: true,
  color: { argb: 'FF1F3864' }
};
const LABEL_FONT: Partial<ExcelJS.Font> = { name: 'Calibri', size: 11, bold: true };
const INPUT_FONT: Partial<ExcelJS.Font> = {
  name: 'Calibri',
  size: 11,
  bold: true,
  color: { argb: 'FF0000FF' }
};
const INPUT_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFEAF1FB' }
};
const TOTAL_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFD9E2F3' }
};
const TOTAL_FONT: Partial<ExcelJS.Font> = { name: 'Calibri', size: 11, bold: true };
const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFB4C6E7' } },
  left: { style: 'thin', color: { argb: 'FFB4C6E7' } },
  bottom: { style: 'thin', color: { argb: 'FFB4C6E7' } },
  right: { style: 'thin', color: { argb: 'FFB4C6E7' } }
};

// Assumptions sheet rows (B4 = Opening Cash and B5 = Reserve Target are formula anchors).
const ASSUMPTION_ROWS = {
  openingCash: 4,
  reserveTarget: 5,
  tyreMultiplier: 6,
  travelFreightMultiplier: 7,
  crewMultiplier: 8,
  sponsorTimingShiftDays: 9,
  fuelSparesMultiplier: 10,
  sponsorSurvival: 11,
  prizeMoneyMultiplier: 12,
  fxShock: 13,
  asOfDate: 14,
  cashRecognitionMode: 15,
  fxHeader: 18,
  fxFirstRow: 19
} as const;

const FX_ORDER: CurrencyCode[] = ['INR', 'GBP', 'EUR', 'USD'];

function majorOf(minor: number): number {
  return Number.isFinite(minor) ? toMajor(minor) : 0;
}

function formatMajorText(minor: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency];
  const major = majorOf(minor);
  const negative = major < 0;
  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(major));
  return `${negative ? '-' : ''}${meta.symbol}${formatted}`;
}

function setColumnWidths(worksheet: ExcelJS.Worksheet, widths: number[]): void {
  widths.forEach((width, index) => {
    worksheet.getColumn(index + 1).width = width;
  });
}

function styleHeaderRow(worksheet: ExcelJS.Worksheet, rowNumber: number, columnCount: number): void {
  for (let col = 1; col <= columnCount; col += 1) {
    const cell = worksheet.getCell(rowNumber, col);
    cell.font = HEADER_FONT;
    cell.fill = HEADER_FILL;
    cell.alignment = { vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  }
  worksheet.getRow(rowNumber).height = 30;
}

function styleBodyCell(cell: ExcelJS.Cell, options: { money?: boolean; wrap?: boolean } = {}): void {
  cell.border = THIN_BORDER;
  cell.alignment = {
    vertical: 'middle',
    wrapText: options.wrap ?? false,
    horizontal: options.money ? 'right' : 'left'
  };
  if (options.money) cell.numFmt = MONEY_FMT;
}

function setInputCell(cell: ExcelJS.Cell, value: number, numFmt: string): void {
  cell.value = value;
  cell.font = INPUT_FONT;
  cell.fill = INPUT_FILL;
  cell.border = THIN_BORDER;
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
  cell.numFmt = numFmt;
}

function setFormulaCell(cell: ExcelJS.Cell, formula: string, numFmt: string): void {
  cell.value = { formula };
  cell.numFmt = numFmt;
  cell.border = THIN_BORDER;
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
}

function addSheetTitle(worksheet: ExcelJS.Worksheet, title: string, lastColumnLetter: string): void {
  worksheet.mergeCells(`A1:${lastColumnLetter}1`);
  const cell = worksheet.getCell('A1');
  cell.value = title;
  cell.font = TITLE_FONT;
  worksheet.getRow(1).height = 24;
}

function freezeTopRow(worksheet: ExcelJS.Worksheet): void {
  worksheet.views = [{ state: 'frozen', ySplit: 1, topLeftCell: 'A2', activeCell: 'A2' }];
}

function setupLandscapeFit(worksheet: ExcelJS.Worksheet): void {
  worksheet.pageSetup.orientation = 'landscape';
  worksheet.pageSetup.fitToPage = true;
  worksheet.pageSetup.fitToWidth = 1;
  worksheet.pageSetup.fitToHeight = 0;
}

/** Engine category multipliers mirrored from the cash-flow expansion (cashflow.ts). */
function engineMultiplierPctForCategoryKey(categoryKey: string, plan: SeasonPlan): number {
  const a = plan.assumptions;
  if (categoryKey === 'tyres') return a.tyreCostMultiplierPct;
  if (
    categoryKey === 'travel' ||
    categoryKey === 'accommodation' ||
    categoryKey === 'freight'
  ) {
    return a.travelFreightMultiplierPct;
  }
  if (
    categoryKey === 'fuel' ||
    categoryKey === 'spare_parts' ||
    categoryKey === 'maintenance'
  ) {
    return a.fuelSparesMultiplierPct;
  }
  if (categoryKey === 'engineering' || categoryKey === 'mechanics') {
    return a.crewRateMultiplierPct;
  }
  return 100;
}

/** Assumptions cell (e.g. B6) driving a Budget_Model row, or null when unadjusted (1.00x). */
function multiplierAssumptionCell(categoryKey: string): string | null {
  if (categoryKey === 'tyres') return `B${ASSUMPTION_ROWS.tyreMultiplier}`;
  if (
    categoryKey === 'travel' ||
    categoryKey === 'accommodation' ||
    categoryKey === 'freight'
  ) {
    return `B${ASSUMPTION_ROWS.travelFreightMultiplier}`;
  }
  if (categoryKey === 'engineering' || categoryKey === 'mechanics') {
    return `B${ASSUMPTION_ROWS.crewMultiplier}`;
  }
  if (
    categoryKey === 'fuel' ||
    categoryKey === 'spare_parts' ||
    categoryKey === 'maintenance'
  ) {
    return `B${ASSUMPTION_ROWS.fuelSparesMultiplier}`;
  }
  return null;
}

interface BudgetModelRow {
  label: string;
  accountingClass: 'opex' | 'capex';
  baseMajor: number;
  multiplierFormula: string | null;
  sharePct: number;
}

interface RevenueScheduleRow {
  sourceName: string;
  counterparty: string;
  typeLabel: string;
  dueDate: string;
  currency: CurrencyCode;
  status: string;
  amountMajor: number;
  receivedMajor: number;
  confidencePct: number;
}

export async function buildExcelWorkbook(
  plan: SeasonPlan,
  evaluation: FinancialEvaluation,
  risks: FinancialRiskItem[],
  recommendations: CalculatedRecommendation[]
): Promise<ExcelJS.Workbook> {
  const base = plan.baseCurrency;
  const assumptions = plan.assumptions;

  // ------------------------------------------------------------------------
  // Pre-compute model rows (pure data; sheets are created in tab order below)
  // ------------------------------------------------------------------------
  const budgetRows: BudgetModelRow[] = [];
  for (const item of evaluation.categoryBreakdown) {
    const plainKey = item.category.startsWith('custom:') ? '' : item.category;
    const engineMultPct = engineMultiplierPctForCategoryKey(plainKey, plan);
    const assumptionCell = multiplierAssumptionCell(plainKey);
    const pieces: Array<{ accountingClass: 'opex' | 'capex'; minor: number }> = [
      { accountingClass: 'opex', minor: item.opexMinor },
      { accountingClass: 'capex', minor: item.capexMinor }
    ];
    for (const piece of pieces) {
      if (piece.minor <= 0) continue;
      // Undo the engine-applied multiplier so the Excel Adjusted formula
      // (Base x Assumptions multiplier) reconciles to the engine totals
      // at the plan's current assumptions.
      const baseMinor =
        engineMultPct > 0 && engineMultPct !== 100
          ? Math.round((piece.minor * 100) / engineMultPct)
          : piece.minor;
      budgetRows.push({
        label: item.label,
        accountingClass: piece.accountingClass,
        baseMajor: majorOf(baseMinor),
        multiplierFormula: assumptionCell ? `Assumptions!${assumptionCell}/100` : null,
        sharePct:
          evaluation.totalSeasonBudgetMinor > 0
            ? Number(((piece.minor / evaluation.totalSeasonBudgetMinor) * 100).toFixed(1))
            : 0
      });
    }
  }

  const revenueRows: RevenueScheduleRow[] = [];
  for (const src of plan.fundingSources) {
    if (src.status === 'defaulted') continue;
    const typeLabel = FUNDING_TYPE_LABELS[src.type] ?? src.type;
    const toBaseMajor = (minor: number) =>
      majorOf(
        convertMinorToBase(minor, src.currency, base, plan.fxRatesToBase, assumptions.fxShockPct)
      );
    if (src.tranches && src.tranches.length > 0) {
      for (const tranche of src.tranches) {
        if (tranche.status === 'defaulted') continue;
        const received = Math.min(
          Math.max(0, Math.round(tranche.receivedMinor)),
          Math.max(0, Math.round(tranche.amountMinor))
        );
        revenueRows.push({
          sourceName: `${src.name} - ${tranche.label}`,
          counterparty: src.counterparty,
          typeLabel,
          dueDate: tranche.dueDate,
          currency: src.currency,
          status: tranche.status,
          amountMajor: toBaseMajor(tranche.amountMinor),
          receivedMajor: toBaseMajor(received),
          confidencePct: tranche.confidencePct
        });
      }
    } else {
      const received = Math.min(
        Math.max(0, Math.round(src.receivedAmountMinor)),
        Math.max(0, Math.round(src.contractedAmountMinor))
      );
      revenueRows.push({
        sourceName: src.name,
        counterparty: src.counterparty,
        typeLabel,
        dueDate: src.expectedDate,
        currency: src.currency,
        status: src.status,
        amountMajor: toBaseMajor(src.contractedAmountMinor),
        receivedMajor: toBaseMajor(received),
        confidencePct: src.confidencePct
      });
    }
  }

  // Stable chronological sort (engine ledger is already date-ordered).
  const ledgerRows = [...evaluation.ledger].sort((a, b) => a.date.localeCompare(b.date));

  const budgetFirstRow = 2;
  const budgetLastRow = budgetRows.length > 0 ? budgetFirstRow + budgetRows.length - 1 : 2;
  const revenueLastRow = revenueRows.length > 0 ? revenueRows.length + 1 : 2;
  const ledgerLastRow = ledgerRows.length > 0 ? ledgerRows.length + 1 : 2;

  // ------------------------------------------------------------------------
  // Workbook shell
  // ------------------------------------------------------------------------
  const workbook = new ExcelJS.Workbook();
  const parsedUpdated = new Date(plan.updatedAt);
  const createdDate = Number.isNaN(parsedUpdated.getTime()) ? new Date() : parsedUpdated;
  workbook.creator = 'Motorsport Season Planner';
  workbook.lastModifiedBy = 'Motorsport Season Planner';
  workbook.created = createdDate;
  workbook.modified = createdDate;

  // ------------------------------------------------------------------------
  // 1. Assumptions (blue = editable inputs)
  // ------------------------------------------------------------------------
  const assumptionsSheet = workbook.addWorksheet('Assumptions');
  setColumnWidths(assumptionsSheet, [34, 22, 62]);
  addSheetTitle(assumptionsSheet, 'Assumptions - editable inputs are shown in blue', 'C');

  const infoRow = (
    worksheet: ExcelJS.Worksheet,
    row: number,
    label: string,
    value: string | number,
    note: string
  ) => {
    const labelCell = worksheet.getCell(row, 1);
    labelCell.value = label;
    labelCell.font = LABEL_FONT;
    labelCell.border = THIN_BORDER;
    const valueCell = worksheet.getCell(row, 2);
    valueCell.value = value;
    valueCell.border = THIN_BORDER;
    valueCell.alignment = { vertical: 'middle', wrapText: true };
    const noteCell = worksheet.getCell(row, 3);
    noteCell.value = note;
    noteCell.border = THIN_BORDER;
    noteCell.alignment = { vertical: 'middle', wrapText: true };
  };

  infoRow(assumptionsSheet, 2, 'Plan Name', plan.name, plan.templateBadge);
  infoRow(assumptionsSheet, 3, 'Base Currency', base, 'All model sheets are denominated in major units of this currency.');
  assumptionsSheet.getCell(3, 2).alignment = { horizontal: 'center', vertical: 'middle' };

  const moneyNote = `${base} major units`;
  const inputRow = (
    row: number,
    label: string,
    value: number,
    numFmt: string,
    note: string
  ) => {
    const labelCell = assumptionsSheet.getCell(row, 1);
    labelCell.value = label;
    labelCell.font = LABEL_FONT;
    labelCell.border = THIN_BORDER;
    setInputCell(assumptionsSheet.getCell(row, 2), value, numFmt);
    const noteCell = assumptionsSheet.getCell(row, 3);
    noteCell.value = note;
    noteCell.border = THIN_BORDER;
    noteCell.alignment = { vertical: 'middle', wrapText: true };
  };

  inputRow(ASSUMPTION_ROWS.openingCash, 'Opening Cash', majorOf(assumptions.openingCashMinor), MONEY_FMT, moneyNote);
  inputRow(ASSUMPTION_ROWS.reserveTarget, 'Reserve Target', majorOf(assumptions.contingencyReserveTargetMinor), MONEY_FMT, moneyNote);
  inputRow(ASSUMPTION_ROWS.tyreMultiplier, 'Tyre Multiplier %', assumptions.tyreCostMultiplierPct, INTEGER_PCT_FMT, '100 = 1.00x. Live input driving Budget_Model tyre rows.');
  inputRow(ASSUMPTION_ROWS.travelFreightMultiplier, 'Travel/Freight Multiplier %', assumptions.travelFreightMultiplierPct, INTEGER_PCT_FMT, '100 = 1.00x. Live input driving travel, accommodation and freight rows.');
  inputRow(ASSUMPTION_ROWS.crewMultiplier, 'Crew Multiplier %', assumptions.crewRateMultiplierPct, INTEGER_PCT_FMT, '100 = 1.00x. Live input driving engineering and mechanics rows.');
  infoRow(assumptionsSheet, ASSUMPTION_ROWS.sponsorTimingShiftDays, 'Sponsor Timing Shift Days', assumptions.sponsorDelayDays, 'Engine snapshot (days). Positive delays sponsor receipts; negative accelerates them.');
  inputRow(ASSUMPTION_ROWS.fuelSparesMultiplier, 'Fuel/Spares Multiplier %', assumptions.fuelSparesMultiplierPct, INTEGER_PCT_FMT, '100 = 1.00x. Live input driving fuel, spare parts and maintenance rows.');
  infoRow(assumptionsSheet, ASSUMPTION_ROWS.sponsorSurvival, 'Primary Sponsor Survival %', assumptions.primarySponsorSurvivalPct, 'Engine snapshot (100 = intact; 0 = withdrawn).');
  infoRow(assumptionsSheet, ASSUMPTION_ROWS.prizeMoneyMultiplier, 'Prize Money Multiplier %', assumptions.prizeMoneyMultiplierPct, 'Engine snapshot (100 = 1.00x expected prize money).');
  infoRow(assumptionsSheet, ASSUMPTION_ROWS.fxShock, 'FX Shock %', assumptions.fxShockPct, 'Engine snapshot applied to non-base currency conversions.');

  infoRow(assumptionsSheet, ASSUMPTION_ROWS.asOfDate, 'As Of Date', assumptions.asOfDate, 'Valuation / cash-flow start date (YYYY-MM-DD).');
  infoRow(assumptionsSheet, ASSUMPTION_ROWS.cashRecognitionMode, 'Cash Recognition Mode', assumptions.cashRecognitionMode, 'How unreceived funding is recognised in the engine ledger.');

  const fxTitle = assumptionsSheet.getCell(ASSUMPTION_ROWS.fxHeader - 1, 1);
  fxTitle.value = 'FX Rates';
  fxTitle.font = SECTION_FONT;
  assumptionsSheet.getCell(ASSUMPTION_ROWS.fxHeader, 1).value = 'Currency';
  assumptionsSheet.getCell(ASSUMPTION_ROWS.fxHeader, 2).value = `Rate to Base (${base})`;
  assumptionsSheet.getCell(ASSUMPTION_ROWS.fxHeader, 3).value = 'Notes';
  styleHeaderRow(assumptionsSheet, ASSUMPTION_ROWS.fxHeader, 3);
  FX_ORDER.forEach((currency, index) => {
    const row = ASSUMPTION_ROWS.fxFirstRow + index;
    const labelCell = assumptionsSheet.getCell(row, 1);
    labelCell.value = currency;
    labelCell.font = LABEL_FONT;
    labelCell.border = THIN_BORDER;
    labelCell.alignment = { horizontal: 'center', vertical: 'middle' };
    const rateCell = assumptionsSheet.getCell(row, 2);
    rateCell.value = plan.fxRatesToBase[currency];
    rateCell.numFmt = '0.000000';
    rateCell.border = THIN_BORDER;
    rateCell.alignment = { horizontal: 'right', vertical: 'middle' };
    const noteCell = assumptionsSheet.getCell(row, 3);
    noteCell.value =
      currency === base
        ? 'Base currency (rate 1).'
        : `Base-currency units per 1 ${currency}; last updated ${plan.fxLastUpdated}.`;
    noteCell.border = THIN_BORDER;
    noteCell.alignment = { vertical: 'middle', wrapText: true };
  });

  // ------------------------------------------------------------------------
  // 2. Executive Summary (live formulas over the model sheets)
  // ------------------------------------------------------------------------
  const summarySheet = workbook.addWorksheet('Executive Summary');
  setColumnWidths(summarySheet, [42, 24, 64]);
  addSheetTitle(summarySheet, 'Executive Summary', 'C');

  infoRow(summarySheet, 2, 'Plan', plan.name, plan.templateBadge);
  infoRow(summarySheet, 3, 'Championship', plan.championshipName, plan.categoryTier);
  infoRow(summarySheet, 4, 'Base Currency', base, 'All values in major units of the base currency unless stated otherwise.');
  summarySheet.getCell(4, 2).alignment = { horizontal: 'center', vertical: 'middle' };
  infoRow(summarySheet, 5, 'Template', plan.templateBadge, plan.description);
  infoRow(summarySheet, 6, 'Season Year', plan.seasonYear, `As of ${assumptions.asOfDate} | Cash recognition: ${assumptions.cashRecognitionMode}`);

  const KPI_HEADER_ROW = 8;
  summarySheet.getCell(KPI_HEADER_ROW, 1).value = 'Metric';
  summarySheet.getCell(KPI_HEADER_ROW, 2).value = 'Value';
  summarySheet.getCell(KPI_HEADER_ROW, 3).value = 'Notes';
  styleHeaderRow(summarySheet, KPI_HEADER_ROW, 3);

  const hasLedger = ledgerRows.length > 0;
  let kpiRow = KPI_HEADER_ROW + 1;
  const kpiRows: Record<string, number> = {};
  const addKpi = (
    key: string,
    label: string,
    value: string | number | { formula: string },
    numFmt: string | null,
    note: string
  ) => {
    const labelCell = summarySheet.getCell(kpiRow, 1);
    labelCell.value = label;
    labelCell.font = LABEL_FONT;
    labelCell.border = THIN_BORDER;
    labelCell.alignment = { vertical: 'middle', wrapText: true };
    const valueCell = summarySheet.getCell(kpiRow, 2);
    valueCell.value = value;
    valueCell.border = THIN_BORDER;
    valueCell.alignment = { horizontal: 'right', vertical: 'middle' };
    if (numFmt) valueCell.numFmt = numFmt;
    const noteCell = summarySheet.getCell(kpiRow, 3);
    noteCell.value = note;
    noteCell.border = THIN_BORDER;
    noteCell.alignment = { vertical: 'middle', wrapText: true };
    kpiRows[key] = kpiRow;
    kpiRow += 1;
  };

  addKpi('openingCash', 'Opening Cash', { formula: `Assumptions!B${ASSUMPTION_ROWS.openingCash}` }, MONEY_FMT, 'Live from Assumptions.');
  addKpi('totalBudget', 'Total Season Budget', { formula: `SUM(Budget_Model!E${budgetFirstRow}:E${budgetLastRow})` }, MONEY_FMT, 'Live sum of Budget_Model adjusted amounts.');
  addKpi('opex', 'Projected Operating Expenses (OpEx)', { formula: `SUMIF(Budget_Model!B${budgetFirstRow}:B${budgetLastRow},"opex",Budget_Model!E${budgetFirstRow}:E${budgetLastRow})` }, MONEY_FMT, 'Live SUMIF over Budget_Model OpEx rows.');
  addKpi('capex', 'Projected Capital Expenses (CapEx)', { formula: `SUMIF(Budget_Model!B${budgetFirstRow}:B${budgetLastRow},"capex",Budget_Model!E${budgetFirstRow}:E${budgetLastRow})` }, MONEY_FMT, 'Live SUMIF over Budget_Model CapEx rows.');
  addKpi('dedicatedContingency', 'Dedicated Contingency', majorOf(evaluation.dedicatedContingencyMinor), MONEY_FMT, 'Engine-calculated snapshot.');
  addKpi('recognizedRevenue', 'Recognized Operating Revenue (Risk-Adjusted)', { formula: `SUM(Revenue_Schedule!K2:K${revenueLastRow})` }, MONEY_FMT, 'Live sum of Revenue_Schedule risk-adjusted column.');
  addKpi('operatingProfit', 'Operating Profit', { formula: `B${kpiRows.recognizedRevenue}-B${kpiRows.opex}` }, MONEY_FMT, 'Profitability: recognized revenue less operating expenses.');
  addKpi('totalReceipts', 'Total Cash Receipts', { formula: `SUM(Cash_Flow_Ledger!D2:D${ledgerLastRow})` }, MONEY_FMT, 'Live sum of Cash_Flow_Ledger inflows.');
  addKpi('totalPayments', 'Total Cash Payments', { formula: `SUM(Cash_Flow_Ledger!E2:E${ledgerLastRow})` }, MONEY_FMT, 'Live sum of Cash_Flow_Ledger outflows.');
  addKpi(
    'seasonEndCash',
    'Projected Season-End Cash',
    { formula: hasLedger ? `Cash_Flow_Ledger!F${ledgerLastRow}` : `Assumptions!B${ASSUMPTION_ROWS.openingCash}` },
    MONEY_FMT,
    'Final running balance on Cash_Flow_Ledger.'
  );
  addKpi(
    'minimumCash',
    'Minimum Cash Balance',
    {
      formula: hasLedger
        ? `MIN(Assumptions!B${ASSUMPTION_ROWS.openingCash},MIN(Cash_Flow_Ledger!F2:F${ledgerLastRow}))`
        : `Assumptions!B${ASSUMPTION_ROWS.openingCash}`
    },
    MONEY_FMT,
    'Liquidity trough across opening balance and dated cash ledger.'
  );
  addKpi('minimumCashDate', 'Minimum Cash Date', evaluation.minimumCashDate ?? '', null, 'Engine snapshot (first trough date).');
  addKpi(
    'reserveTarget',
    'Reserve Target',
    { formula: `Assumptions!B${ASSUMPTION_ROWS.reserveTarget}` },
    MONEY_FMT,
    'Live from Assumptions.'
  );
  addKpi('peakFundingGap', 'Peak Funding Gap', { formula: `IF(B${kpiRows.minimumCash}<0,ABS(B${kpiRows.minimumCash}),0)` }, MONEY_FMT, 'Liquidity shortfall at the trough: max(0, -minimum cash).');
  addKpi('additionalCapital', 'Additional Capital Required', { formula: `MAX(0,B${kpiRows.reserveTarget}-B${kpiRows.minimumCash})` }, MONEY_FMT, 'Capital needed so the trough cash still covers the reserve target.');
  addKpi('solvent', 'Solvent Full Season', { formula: `IF(B${kpiRows.minimumCash}>=0,"Yes","No")` }, null, 'Live from the minimum cash balance sign.');
  addKpi('firstShortfall', 'Date of First Shortfall', evaluation.dateOfFirstShortfall ?? 'None - solvent full season', null, 'Engine snapshot.');
  addKpi('fxExposure', 'Foreign Currency Exposure %', evaluation.foreignCurrencyExposurePct, PCT_POINTS_FMT, 'Share of ledger volume denominated off-base (engine).');
  addKpi('budgetUtilisation', 'Budget Utilisation %', evaluation.budgetUtilisationPct, PCT_POINTS_FMT, 'Actual paid to date as a share of season budget (engine).');

  const noteRow = kpiRow + 1;
  summarySheet.mergeCells(`A${noteRow}:C${noteRow + 2}`);
  const noteCell = summarySheet.getCell(noteRow, 1);
  noteCell.value =
    `Profitability vs liquidity: operating profit (${formatMajorText(evaluation.operatingProfitMinor, base)}) measures full-season revenue less operating expenses, ` +
    `while the minimum cash balance (${formatMajorText(evaluation.minimumCashBalanceMinor, base)} on ${evaluation.minimumCashDate}) measures intra-season liquidity. ` +
    `A profitable season can still breach cash mid-season when obligations fall due before sponsor receipts land; the peak funding gap is ` +
    `${formatMajorText(evaluation.peakFundingGapMinor, base)} and ${formatMajorText(evaluation.additionalCapitalRequiredMinor, base)} of additional capital would be required ` +
    `to hold the reserve target at the trough.`;
  noteCell.font = { name: 'Calibri', size: 11, italic: true };
  noteCell.alignment = { vertical: 'top', wrapText: true };
  summarySheet.getRow(noteRow).height = 60;
  freezeTopRow(summarySheet);

  // ------------------------------------------------------------------------
  // 3. Budget_Model
  // ------------------------------------------------------------------------
  const budgetSheet = workbook.addWorksheet('Budget_Model');
  setColumnWidths(budgetSheet, [36, 18, 20, 18, 22, 14]);
  budgetSheet.getCell(1, 1).value = 'Category';
  budgetSheet.getCell(1, 2).value = 'Accounting Class';
  budgetSheet.getCell(1, 3).value = `Base Amount (${base}, major)`;
  budgetSheet.getCell(1, 4).value = 'Multiplier';
  budgetSheet.getCell(1, 5).value = `Adjusted Amount (${base}, major)`;
  budgetSheet.getCell(1, 6).value = 'Share %';
  styleHeaderRow(budgetSheet, 1, 6);

  budgetRows.forEach((row, index) => {
    const excelRow = budgetFirstRow + index;
    const labelCell = budgetSheet.getCell(excelRow, 1);
    labelCell.value = row.label;
    styleBodyCell(labelCell, { wrap: true });
    const classCell = budgetSheet.getCell(excelRow, 2);
    classCell.value = row.accountingClass;
    styleBodyCell(classCell);
    classCell.alignment = { horizontal: 'center', vertical: 'middle' };
    const baseCell = budgetSheet.getCell(excelRow, 3);
    baseCell.value = row.baseMajor;
    styleBodyCell(baseCell, { money: true });
    const multiplierCell = budgetSheet.getCell(excelRow, 4);
    if (row.multiplierFormula) {
      setFormulaCell(multiplierCell, row.multiplierFormula, MULTIPLIER_FMT);
    } else {
      multiplierCell.value = 1;
      multiplierCell.numFmt = MULTIPLIER_FMT;
      styleBodyCell(multiplierCell, { money: true });
      multiplierCell.numFmt = MULTIPLIER_FMT;
    }
    setFormulaCell(budgetSheet.getCell(excelRow, 5), `C${excelRow}*D${excelRow}`, MONEY_FMT);
    const shareCell = budgetSheet.getCell(excelRow, 6);
    shareCell.value = row.sharePct;
    styleBodyCell(shareCell);
    shareCell.numFmt = PCT_POINTS_FMT;
    shareCell.alignment = { horizontal: 'right', vertical: 'middle' };
  });

  if (budgetRows.length > 0) {
    const totalRow = budgetLastRow + 1;
    const totalLabel = budgetSheet.getCell(totalRow, 1);
    totalLabel.value = 'TOTAL';
    totalLabel.font = TOTAL_FONT;
    totalLabel.fill = TOTAL_FILL;
    totalLabel.border = THIN_BORDER;
    const totalClass = budgetSheet.getCell(totalRow, 2);
    totalClass.fill = TOTAL_FILL;
    totalClass.border = THIN_BORDER;
    const totalBase = budgetSheet.getCell(totalRow, 3);
    totalBase.value = { formula: `SUM(C${budgetFirstRow}:C${budgetLastRow})` };
    totalBase.font = TOTAL_FONT;
    totalBase.fill = TOTAL_FILL;
    totalBase.border = THIN_BORDER;
    totalBase.alignment = { horizontal: 'right', vertical: 'middle' };
    totalBase.numFmt = MONEY_FMT;
    const totalMult = budgetSheet.getCell(totalRow, 4);
    totalMult.fill = TOTAL_FILL;
    totalMult.border = THIN_BORDER;
    const totalAdjusted = budgetSheet.getCell(totalRow, 5);
    totalAdjusted.value = { formula: `SUM(E${budgetFirstRow}:E${budgetLastRow})` };
    totalAdjusted.font = TOTAL_FONT;
    totalAdjusted.fill = TOTAL_FILL;
    totalAdjusted.border = THIN_BORDER;
    totalAdjusted.alignment = { horizontal: 'right', vertical: 'middle' };
    totalAdjusted.numFmt = MONEY_FMT;
    const totalShare = budgetSheet.getCell(totalRow, 6);
    totalShare.fill = TOTAL_FILL;
    totalShare.border = THIN_BORDER;

    const budgetNoteRow = totalRow + 2;
    budgetSheet.mergeCells(`A${budgetNoteRow}:F${budgetNoteRow + 1}`);
    const budgetNote = budgetSheet.getCell(budgetNoteRow, 1);
    budgetNote.value =
      `Notes: Base Amounts are engine-expanded season totals in ${base} major units (FX-converted at plan rates, including the current FX shock). ` +
      'Multiplier cells are live formulas referencing Assumptions (1.00x = unadjusted). At the plan\'s current multipliers, Adjusted Amounts reconcile ' +
      'to the Financial Evaluation category breakdown; changing Assumptions stress-tests category costs within this workbook.';
    budgetNote.font = { name: 'Calibri', size: 10, italic: true };
    budgetNote.alignment = { vertical: 'top', wrapText: true };
    budgetSheet.getRow(budgetNoteRow).height = 42;
  }
  budgetSheet.autoFilter = `A1:F${budgetLastRow}`;
  freezeTopRow(budgetSheet);
  setupLandscapeFit(budgetSheet);

  // ------------------------------------------------------------------------
  // 4. Revenue_Schedule
  // ------------------------------------------------------------------------
  const revenueSheet = workbook.addWorksheet('Revenue_Schedule');
  setColumnWidths(revenueSheet, [38, 26, 22, 14, 12, 20, 20, 20, 20, 14, 22]);
  const revenueHeaders = [
    'Source Name',
    'Counterparty',
    'Type',
    'Due Date',
    'Currency',
    'Status',
    `Amount (${base}, major)`,
    `Received (${base}, major)`,
    `Outstanding (${base}, major)`,
    'Confidence %',
    `Risk-Adjusted (${base}, major)`
  ];
  revenueHeaders.forEach((header, index) => {
    revenueSheet.getCell(1, index + 1).value = header;
  });
  styleHeaderRow(revenueSheet, 1, revenueHeaders.length);

  revenueRows.forEach((row, index) => {
    const excelRow = index + 2;
    const textValues: Array<[number, string]> = [
      [1, row.sourceName],
      [2, row.counterparty],
      [3, row.typeLabel],
      [4, row.dueDate],
      [5, row.currency],
      [6, row.status]
    ];
    for (const [col, value] of textValues) {
      const cell = revenueSheet.getCell(excelRow, col);
      cell.value = value;
      styleBodyCell(cell, { wrap: col <= 3 });
      if (col === 4 || col === 5) cell.alignment = { horizontal: 'center', vertical: 'middle' };
    }
    const amountCell = revenueSheet.getCell(excelRow, 7);
    amountCell.value = row.amountMajor;
    styleBodyCell(amountCell, { money: true });
    const receivedCell = revenueSheet.getCell(excelRow, 8);
    receivedCell.value = row.receivedMajor;
    styleBodyCell(receivedCell, { money: true });
    // Outstanding = Amount - Received; Risk-Adjusted = Received + Outstanding x Confidence.
    setFormulaCell(revenueSheet.getCell(excelRow, 9), `G${excelRow}-H${excelRow}`, MONEY_FMT);
    const confidenceCell = revenueSheet.getCell(excelRow, 10);
    confidenceCell.value = row.confidencePct;
    styleBodyCell(confidenceCell);
    confidenceCell.numFmt = INTEGER_PCT_FMT;
    confidenceCell.alignment = { horizontal: 'right', vertical: 'middle' };
    setFormulaCell(
      revenueSheet.getCell(excelRow, 11),
      `H${excelRow}+I${excelRow}*J${excelRow}/100`,
      MONEY_FMT
    );
  });

  if (revenueRows.length > 0) {
    const totalRow = revenueLastRow + 1;
    revenueSheet.getCell(totalRow, 1).value = 'TOTAL';
    for (let col = 1; col <= revenueHeaders.length; col += 1) {
      const cell = revenueSheet.getCell(totalRow, col);
      cell.font = TOTAL_FONT;
      cell.fill = TOTAL_FILL;
      cell.border = THIN_BORDER;
    }
    revenueSheet.getCell(totalRow, 1).alignment = { vertical: 'middle' };
    const totalFormulas: Array<[number, string]> = [
      [7, `SUM(G2:G${revenueLastRow})`],
      [8, `SUM(H2:H${revenueLastRow})`],
      [9, `SUM(I2:I${revenueLastRow})`],
      [11, `SUM(K2:K${revenueLastRow})`]
    ];
    for (const [col, formula] of totalFormulas) {
      const cell = revenueSheet.getCell(totalRow, col);
      cell.value = { formula };
      cell.numFmt = MONEY_FMT;
      cell.alignment = { horizontal: 'right', vertical: 'middle' };
    }
    const revenueNoteRow = totalRow + 2;
    revenueSheet.mergeCells(`A${revenueNoteRow}:K${revenueNoteRow + 1}`);
    const revenueNote = revenueSheet.getCell(revenueNoteRow, 1);
    revenueNote.value =
      `Notes: Amounts are converted to ${base} major units at plan FX rates including the current FX shock (see Assumptions). ` +
      'Defaulted sources/tranches are excluded, consistent with the engine funding summary. Outstanding and Risk-Adjusted are live formulas.';
    revenueNote.font = { name: 'Calibri', size: 10, italic: true };
    revenueNote.alignment = { vertical: 'top', wrapText: true };
    revenueSheet.getRow(revenueNoteRow).height = 36;
  }
  revenueSheet.autoFilter = `A1:K${revenueLastRow}`;
  freezeTopRow(revenueSheet);
  setupLandscapeFit(revenueSheet);

  // ------------------------------------------------------------------------
  // 5. Cash_Flow_Ledger
  // ------------------------------------------------------------------------
  const ledgerSheet = workbook.addWorksheet('Cash_Flow_Ledger');
  setColumnWidths(ledgerSheet, [13, 46, 12, 20, 20, 22, 24, 26]);
  const ledgerHeaders = [
    'Date',
    'Title',
    'Direction',
    `Inflow (${base})`,
    `Outflow (${base})`,
    `Running Balance (${base})`,
    'Category / Source Type',
    'Event'
  ];
  ledgerHeaders.forEach((header, index) => {
    ledgerSheet.getCell(1, index + 1).value = header;
  });
  styleHeaderRow(ledgerSheet, 1, ledgerHeaders.length);

  ledgerRows.forEach((entry, index) => {
    const excelRow = index + 2;
    const dateCell = ledgerSheet.getCell(excelRow, 1);
    dateCell.value = entry.date;
    styleBodyCell(dateCell);
    dateCell.alignment = { horizontal: 'center', vertical: 'middle' };
    const titleCell = ledgerSheet.getCell(excelRow, 2);
    titleCell.value = entry.title;
    styleBodyCell(titleCell, { wrap: true });
    const directionCell = ledgerSheet.getCell(excelRow, 3);
    directionCell.value = entry.direction;
    styleBodyCell(directionCell);
    directionCell.alignment = { horizontal: 'center', vertical: 'middle' };
    const inflowCell = ledgerSheet.getCell(excelRow, 4);
    inflowCell.value = entry.direction === 'inflow' ? majorOf(entry.amountMinor) : 0;
    styleBodyCell(inflowCell, { money: true });
    const outflowCell = ledgerSheet.getCell(excelRow, 5);
    outflowCell.value = entry.direction === 'outflow' ? majorOf(entry.amountMinor) : 0;
    styleBodyCell(outflowCell, { money: true });
    // Live running balance: first row seeds from editable Opening Cash (Assumptions!B4).
    const balanceFormula =
      index === 0
        ? `Assumptions!B${ASSUMPTION_ROWS.openingCash}+D${excelRow}-E${excelRow}`
        : `F${excelRow - 1}+D${excelRow}-E${excelRow}`;
    setFormulaCell(ledgerSheet.getCell(excelRow, 6), balanceFormula, MONEY_FMT);
    const categoryCell = ledgerSheet.getCell(excelRow, 7);
    categoryCell.value = entry.categoryOrSourceType;
    styleBodyCell(categoryCell, { wrap: true });
    const eventCell = ledgerSheet.getCell(excelRow, 8);
    eventCell.value = entry.eventName ?? '';
    styleBodyCell(eventCell, { wrap: true });
  });
  ledgerSheet.autoFilter = `A1:H${ledgerLastRow}`;
  freezeTopRow(ledgerSheet);
  setupLandscapeFit(ledgerSheet);

  // ------------------------------------------------------------------------
  // 6. Risks_&_Sources
  // ------------------------------------------------------------------------
  const risksSheet = workbook.addWorksheet('Risks_&_Sources');
  setColumnWidths(risksSheet, [30, 34, 14, 24, 24, 34, 18, 16]);

  let risksRow = 1;
  const sectionHeading = (text: string) => {
    const cell = risksSheet.getCell(risksRow, 1);
    cell.value = text;
    cell.font = SECTION_FONT;
    risksRow += 1;
  };
  const tableHeader = (headers: string[]) => {
    headers.forEach((header, index) => {
      risksSheet.getCell(risksRow, index + 1).value = header;
    });
    styleHeaderRow(risksSheet, risksRow, headers.length);
    risksRow += 1;
  };

  sectionHeading('Financial Risk Register');
  tableHeader(['Code', 'Title', 'Severity', 'Metric Value', 'Threshold Value', 'Description', 'Affected Dates']);
  if (risks.length === 0) {
    const cell = risksSheet.getCell(risksRow, 1);
    cell.value = 'No financial risks identified for this plan evaluation.';
    cell.font = { name: 'Calibri', size: 11, italic: true };
    risksRow += 1;
  } else {
    for (const risk of risks) {
      const values = [
        risk.code,
        risk.title,
        risk.severity,
        risk.metricValue,
        risk.thresholdValue,
        risk.description,
        risk.affectedDates ?? ''
      ];
      values.forEach((value, index) => {
        const cell = risksSheet.getCell(risksRow, index + 1);
        cell.value = value;
        styleBodyCell(cell, { wrap: true });
        if (index === 2) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.font = { name: 'Calibri', size: 11, bold: true };
        }
      });
      risksRow += 1;
    }
  }

  risksRow += 1;
  sectionHeading('Calculation-Backed Recommendations');
  tableHeader([
    'Title',
    'Rationale',
    'Risk Code',
    'Impact Summary',
    `Delta Min Cash (${base})`,
    `Delta Season-End Cash (${base})`,
    `Delta Operating Profit (${base})`,
    'Eliminates Shortfall'
  ]);
  if (recommendations.length === 0) {
    const cell = risksSheet.getCell(risksRow, 1);
    cell.value = 'No calculation-backed recommendations for this plan evaluation.';
    cell.font = { name: 'Calibri', size: 11, italic: true };
    risksRow += 1;
  } else {
    for (const rec of recommendations) {
      const textPairs: Array<[number, string]> = [
        [1, rec.title],
        [2, rec.rationale],
        [3, rec.riskCode],
        [4, rec.impactSummary],
        [8, rec.eliminatesShortfall ? 'Yes' : 'No']
      ];
      for (const [col, value] of textPairs) {
        const cell = risksSheet.getCell(risksRow, col);
        cell.value = value;
        styleBodyCell(cell, { wrap: true });
        if (col === 3 || col === 8) cell.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      const moneyPairs: Array<[number, number]> = [
        [5, rec.deltaMinCashMinor],
        [6, rec.deltaSeasonEndCashMinor],
        [7, rec.deltaOperatingProfitMinor]
      ];
      for (const [col, minor] of moneyPairs) {
        const cell = risksSheet.getCell(risksRow, col);
        cell.value = majorOf(minor);
        styleBodyCell(cell, { money: true });
      }
      risksRow += 1;
    }
  }

  risksRow += 1;
  sectionHeading('Source Registry');
  tableHeader(['ID', 'Title', 'Publisher', 'Publication Date', 'URL', 'Key Figures', 'Limitations']);
  for (const source of SOURCE_REGISTRY) {
    const values = [
      source.id,
      source.title,
      source.publisher,
      source.publicationDate,
      source.url,
      source.keyFigures,
      source.limitations
    ];
    values.forEach((value, index) => {
      const cell = risksSheet.getCell(risksRow, index + 1);
      cell.value = value;
      styleBodyCell(cell, { wrap: true });
    });
    risksRow += 1;
  }
  freezeTopRow(risksSheet);
  setupLandscapeFit(risksSheet);

  return workbook;
}

export async function exportPlanToXlsxBuffer(
  plan: SeasonPlan,
  evaluation: FinancialEvaluation,
  risks: FinancialRiskItem[],
  recommendations: CalculatedRecommendation[]
): Promise<Uint8Array> {
  const workbook = await buildExcelWorkbook(plan, evaluation, risks, recommendations);
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as unknown as Uint8Array);
}
