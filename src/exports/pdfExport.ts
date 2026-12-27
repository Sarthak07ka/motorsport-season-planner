import { jsPDF } from 'jspdf';
import autoTable, { type UserOptions } from 'jspdf-autotable';
import type {
  CalculatedRecommendation,
  CurrencyCode,
  FinancialEvaluation,
  FinancialRiskItem,
  SeasonPlan
} from '../engine/types';
import { CURRENCY_META, FUNDING_TYPE_LABELS, toMajor } from '../engine/money';
import { SOURCE_REGISTRY } from '../data/sourceRegistry';

/**
 * jsPDF's built-in fonts use WinAnsi encoding, which cannot render symbols
 * such as the rupee sign or Greek delta. This sanitiser maps those glyphs to
 * safe ASCII equivalents before any text reaches the document.
 */
function pdfSafe(text: string): string {
  return text
    .replace(/₹/g, 'INR ')
    .replace(/Δ/g, 'Delta ')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/→/g, '->')
    .replace(/×/g, 'x')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"');
}

/** Minor units -> "INR 1,31,700.00" (ASCII-safe for jsPDF standard fonts). */
function formatAmount(minor: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency];
  const major = toMajor(minor);
  const negative = major < 0;
  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(major));
  return pdfSafe(`${negative ? '-' : ''}${currency} ${formatted}`);
}

/** Grouped major-units number without a currency prefix (for tables with a currency column). */
function formatMajorPlain(minor: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency];
  return new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(toMajor(minor));
}

interface AutoTableResultDoc {
  lastAutoTable?: { finalY?: number };
}

type TableRunOptions = {
  fontSize?: number;
  columnStyles?: UserOptions['columnStyles'];
};

/**
 * Builds a multi-page institutional financial report:
 * Executive Summary, Profitability vs Liquidity callout, Budget Breakdown,
 * Revenue Certainty, Monthly Cash-Flow Forecast, Risks & Recommendations,
 * and Assumptions / Limitations / Sources.
 */
export function buildFinancialReportPdf(
  plan: SeasonPlan,
  evaluation: FinancialEvaluation,
  risks: FinancialRiskItem[],
  recommendations: CalculatedRecommendation[]
): jsPDF {
  const base = plan.baseCurrency;
  const assumptions = plan.assumptions;
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  doc.setProperties({
    title: pdfSafe(`${plan.name} - Financial Report`),
    author: 'Motorsport Season Planner',
    creator: 'Motorsport Season Planner',
    subject: pdfSafe(`${plan.championshipName} (${plan.seasonYear}) financial plan report`)
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const MARGIN = 14;
  const TOP = 16;
  const BOTTOM_LIMIT = pageHeight - 14;
  const CONTENT_WIDTH = pageWidth - MARGIN * 2;
  let y = TOP;

  const drawFooter = (pageNumber: number) => {
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, pageHeight - 11, pageWidth - MARGIN, pageHeight - 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(pdfSafe(`Motorsport Season Planner | ${plan.name}`), MARGIN, pageHeight - 8, {
      maxWidth: CONTENT_WIDTH - 24
    });
    doc.text(`Page ${pageNumber}`, pageWidth - MARGIN, pageHeight - 8, { align: 'right' });
    doc.setTextColor(0, 0, 0);
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > BOTTOM_LIMIT) {
      doc.addPage();
      y = TOP;
      drawFooter(doc.getCurrentPageInfo().pageNumber);
    }
  };

  const runTable = (head: string[], body: string[][], options: TableRunOptions = {}): void => {
    autoTable(doc, {
      head: [head],
      body,
      startY: y,
      margin: { left: MARGIN, right: MARGIN, top: TOP, bottom: 16 },
      tableWidth: CONTENT_WIDTH,
      theme: 'striped',
      styles: {
        font: 'helvetica',
        fontSize: options.fontSize ?? 9,
        cellPadding: 2.2,
        overflow: 'linebreak',
        textColor: [15, 23, 42],
        lineColor: [203, 213, 225],
        lineWidth: 0.15
      },
      headStyles: {
        fillColor: [31, 41, 55],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: options.fontSize ?? 9
      },
      alternateRowStyles: { fillColor: [241, 245, 249] },
      columnStyles: options.columnStyles,
      didDrawPage: (data) => {
        drawFooter(data.pageNumber);
      }
    });
    const finalY = (doc as unknown as AutoTableResultDoc).lastAutoTable?.finalY;
    y = (typeof finalY === 'number' ? finalY : y + 10) + 6;
  };

  const sectionTitle = (title: string) => {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(31, 41, 55);
    doc.text(pdfSafe(title), MARGIN, y);
    y += 2.5;
    doc.setDrawColor(31, 41, 55);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, y, pageWidth - MARGIN, y);
    y += 7;
  };

  const paragraph = (text: string, fontSize = 10) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(pdfSafe(text), CONTENT_WIDTH);
    for (const line of lines) {
      ensureSpace(6);
      doc.text(line, MARGIN, y);
      y += fontSize * 0.45 + 1;
    }
    y += 3;
  };

  const money = (minor: number) => formatAmount(minor, base);
  const pct = (value: number) => `${value.toFixed(1)}%`;
  const rightAlign = (count: number): UserOptions['columnStyles'] => {
    const styles: NonNullable<UserOptions['columnStyles']> = {};
    for (let i = 1; i <= count; i += 1) styles[i] = { halign: 'right' };
    return styles;
  };

  // ----------------------------------------------------------------------
  // Cover banner + plan metadata
  // ----------------------------------------------------------------------
  doc.setFillColor(31, 41, 55);
  doc.rect(0, 0, pageWidth, 31, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('MOTORSPORT SEASON PLANNER', MARGIN, 9);
  doc.setFontSize(14);
  const titleLines = doc.splitTextToSize(pdfSafe(plan.name), CONTENT_WIDTH).slice(0, 2);
  let coverY = 16;
  for (const line of titleLines) {
    doc.text(line, MARGIN, coverY);
    coverY += 6;
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    pdfSafe(`${plan.championshipName} | Season ${plan.seasonYear} | Base currency ${base}`),
    MARGIN,
    Math.min(coverY + 1, 29)
  );
  doc.setTextColor(0, 0, 0);
  y = 40;

  const metaLines: Array<[string, string]> = [
    ['Template', `${plan.templateBadge}${plan.isIllustrativeCaseStudy ? ' (synthetic educational case study - not audited team financials)' : ''}`],
    ['Category Tier', plan.categoryTier],
    ['Description', plan.description],
    ['As Of Date', assumptions.asOfDate],
    ['Cash Recognition', assumptions.cashRecognitionMode],
    ['Prepared', new Date().toISOString().slice(0, 10)]
  ];
  doc.setFontSize(10);
  for (const [label, value] of metaLines) {
    const wrapped = doc.splitTextToSize(pdfSafe(value), CONTENT_WIDTH - 38);
    ensureSpace(wrapped.length * 4.6 + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(31, 41, 55);
    doc.text(pdfSafe(label), MARGIN, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    wrapped.forEach((line: string, index: number) => {
      doc.text(line, MARGIN + 38, y + index * 4.6);
    });
    y += wrapped.length * 4.6 + 1.5;
  }
  y += 4;

  // ----------------------------------------------------------------------
  // 1. Executive Summary
  // ----------------------------------------------------------------------
  sectionTitle('1. Executive Summary');
  const kpiBody: string[][] = [
    ['Total Season Budget', money(evaluation.totalSeasonBudgetMinor)],
    ['Projected OpEx', money(evaluation.projectedOpexMinor)],
    ['Projected CapEx', money(evaluation.projectedCapexMinor)],
    ['Dedicated Contingency', money(evaluation.dedicatedContingencyMinor)],
    ['Actual Paid To Date', money(evaluation.actualPaidToDateMinor)],
    ['Budget Utilisation', pct(evaluation.budgetUtilisationPct)],
    ['Recognized Operating Revenue', money(evaluation.recognizedOperatingRevenueMinor)],
    ['Operating Profit', money(evaluation.operatingProfitMinor)],
    ['Opening Cash', money(evaluation.openingCashMinor)],
    ['Total Cash Receipts', money(evaluation.totalCashReceiptsMinor)],
    ['Total Cash Payments', money(evaluation.totalCashPaymentsMinor)],
    ['Projected Season-End Cash', money(evaluation.projectedSeasonEndCashMinor)],
    ['Minimum Cash Balance', money(evaluation.minimumCashBalanceMinor)],
    ['Minimum Cash Date', evaluation.minimumCashDate ?? '-'],
    ['Peak Funding Gap', money(evaluation.peakFundingGapMinor)],
    ['Reserve Target', money(evaluation.reserveTargetMinor)],
    ['Additional Capital Required', money(evaluation.additionalCapitalRequiredMinor)],
    ['Solvent Full Season', evaluation.solventFullSeason ? 'Yes' : 'No'],
    ['Foreign Currency Exposure', pct(evaluation.foreignCurrencyExposurePct)]
  ];
  runTable(['Metric', 'Value'], kpiBody, { columnStyles: rightAlign(1) });

  // Profitability vs Liquidity callout
  doc.setFontSize(10);
  const calloutText =
    `Operating Profit of ${money(evaluation.operatingProfitMinor)} and Projected Season-End Cash of ${money(evaluation.projectedSeasonEndCashMinor)} describe full-season profitability and closing liquidity, ` +
    `but neither captures the intra-season trough: Minimum Cash Balance of ${money(evaluation.minimumCashBalanceMinor)} on ${evaluation.minimumCashDate} ` +
    `(Peak Funding Gap ${money(evaluation.peakFundingGapMinor)}). A season can be profitable yet illiquid when obligation dates precede sponsor receipts. ` +
    (evaluation.solventFullSeason
      ? 'On current assumptions the plan remains cash-positive throughout the season. '
      : `On current assumptions the plan breaches zero cash (first shortfall ${evaluation.dateOfFirstShortfall ?? 'n/a'}). `) +
    `Additional capital of ${money(evaluation.additionalCapitalRequiredMinor)} would be required to keep cash at or above the ${money(evaluation.reserveTargetMinor)} reserve target at the trough.`;
  const calloutLines = doc.splitTextToSize(pdfSafe(calloutText), CONTENT_WIDTH - 12);
  const calloutHeight = calloutLines.length * 4.8 + 16;
  ensureSpace(calloutHeight + 4);
  const boxTop = y - 5;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.rect(MARGIN, boxTop, CONTENT_WIDTH, calloutHeight, 'DF');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(31, 41, 55);
  doc.text('Profitability vs Liquidity', MARGIN + 6, boxTop + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  calloutLines.forEach((line: string, index: number) => {
    doc.text(line, MARGIN + 6, boxTop + 14 + index * 4.8);
  });
  doc.setTextColor(0, 0, 0);
  y = boxTop + calloutHeight + 8;

  // ----------------------------------------------------------------------
  // 2. Budget Breakdown
  // ----------------------------------------------------------------------
  sectionTitle('2. Budget Breakdown');
  if (evaluation.categoryBreakdown.length === 0) {
    paragraph('No budget categories are present in this evaluation.');
  } else {
    runTable(
      ['Category', 'Budgeted', 'Actual Paid', 'OpEx', 'CapEx', 'Share'],
      evaluation.categoryBreakdown.map((item) => [
        pdfSafe(item.label),
        money(item.budgetedMinor),
        money(item.actualPaidMinor),
        money(item.opexMinor),
        money(item.capexMinor),
        pct(item.sharePct)
      ]),
      {
        fontSize: 8,
        columnStyles: {
          0: { cellWidth: 38 },
          1: { cellWidth: 30, halign: 'right' },
          2: { cellWidth: 30, halign: 'right' },
          3: { cellWidth: 30, halign: 'right' },
          4: { cellWidth: 28, halign: 'right' },
          5: { cellWidth: 16, halign: 'right' }
        }
      }
    );
  }

  // ----------------------------------------------------------------------
  // 3. Revenue Certainty
  // ----------------------------------------------------------------------
  sectionTitle('3. Revenue Certainty');
  runTable(
    ['Funding Measure', 'Value'],
    [
      ['Received', money(evaluation.funding.receivedMinor)],
      ['Contracted Committed', money(evaluation.funding.contractedCommittedMinor)],
      ['Expected (Risk-Adjusted)', money(evaluation.funding.expectedRiskAdjustedMinor)],
      ['Total Projected (Unadjusted)', money(evaluation.funding.totalProjectedUnadjustedMinor)],
      ['Outstanding Contracted', money(evaluation.funding.outstandingContractedMinor)],
      ['Speculative Uncontracted', money(evaluation.funding.speculativeUncontractedMinor)],
      [
        'Largest Sponsor',
        pdfSafe(`${evaluation.funding.largestSponsorName} (${pct(evaluation.funding.largestSponsorSharePct)} of risk-adjusted funding)`)
      ],
      ['Cash Recognition Mode', assumptions.cashRecognitionMode]
    ],
    { columnStyles: rightAlign(1) }
  );

  const fundingBody: string[][] = [];
  for (const src of plan.fundingSources) {
    if (src.status === 'defaulted') continue;
    const typeLabel = FUNDING_TYPE_LABELS[src.type] ?? src.type;
    if (src.tranches && src.tranches.length > 0) {
      for (const tranche of src.tranches) {
        if (tranche.status === 'defaulted') continue;
        const received = Math.min(
          Math.max(0, Math.round(tranche.receivedMinor)),
          Math.max(0, Math.round(tranche.amountMinor))
        );
        fundingBody.push([
          pdfSafe(`${src.name} - ${tranche.label}`),
          pdfSafe(typeLabel),
          tranche.status,
          src.currency,
          formatMajorPlain(tranche.amountMinor, src.currency),
          formatMajorPlain(received, src.currency),
          pct(tranche.confidencePct)
        ]);
      }
    } else {
      const received = Math.min(
        Math.max(0, Math.round(src.receivedAmountMinor)),
        Math.max(0, Math.round(src.contractedAmountMinor))
      );
      fundingBody.push([
        pdfSafe(src.name),
        pdfSafe(typeLabel),
        src.status,
        src.currency,
        formatMajorPlain(src.contractedAmountMinor, src.currency),
        formatMajorPlain(received, src.currency),
        pct(src.confidencePct)
      ]);
    }
  }
  if (fundingBody.length === 0) {
    paragraph('No non-defaulted funding sources are present in this plan.');
  } else {
    paragraph(
      `Per-source amounts below are in each source's original currency (major units); the engine converts them to ${base} at plan FX rates for the summary above. Defaulted items are excluded, consistent with the engine funding summary.`
    );
    runTable(
      ['Source', 'Type', 'Status', 'Ccy', 'Amount', 'Received', 'Confidence'],
      fundingBody,
      {
        fontSize: 8.5,
        columnStyles: {
          0: { cellWidth: 46 },
          1: { cellWidth: 28 },
          2: { cellWidth: 27 },
          3: { cellWidth: 11, halign: 'center' },
          4: { cellWidth: 24, halign: 'right' },
          5: { cellWidth: 24, halign: 'right' },
          6: { cellWidth: 15, halign: 'right' }
        }
      }
    );
  }

  // ----------------------------------------------------------------------
  // 4. Monthly Cash-Flow Forecast
  // ----------------------------------------------------------------------
  sectionTitle('4. Monthly Cash-Flow Forecast');
  if (evaluation.monthlyCashFlow.length === 0) {
    paragraph('No monthly cash-flow periods are present in this evaluation.');
  } else {
    runTable(
      ['Month', 'Opening', 'Receipts', 'Payments', 'Net', 'Closing'],
      evaluation.monthlyCashFlow.map((period) => [
        pdfSafe(period.label),
        money(period.openingCashMinor),
        money(period.receiptsMinor),
        money(period.paymentsMinor),
        money(period.netMovementMinor),
        money(period.closingCashMinor)
      ]),
      {
        fontSize: 8.5,
        columnStyles: { 0: { cellWidth: 28 }, 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } }
      }
    );
  }

  // ----------------------------------------------------------------------
  // 5. Risks & Recommendations
  // ----------------------------------------------------------------------
  sectionTitle('5. Risks & Recommendations');
  if (risks.length === 0) {
    paragraph('No financial risks were identified for this plan evaluation.');
  } else {
    runTable(
      ['Severity', 'Risk', 'Metric / Threshold', 'Description'],
      risks.map((risk) => [
        risk.severity.toUpperCase(),
        pdfSafe(risk.title),
        pdfSafe(`Metric: ${risk.metricValue}\nThreshold: ${risk.thresholdValue}`),
        pdfSafe(risk.description)
      ]),
      {
        fontSize: 8.5,
        columnStyles: {
          0: { cellWidth: 20, halign: 'center' },
          1: { cellWidth: 42 },
          2: { cellWidth: 38 }
        }
      }
    );
  }

  if (recommendations.length === 0) {
    paragraph('No calculation-backed recommendations were generated for this plan evaluation.');
  } else {
    runTable(
      ['Recommendation', 'Rationale', 'Delta Min Cash', 'Delta Season-End', 'Delta Profit', 'Fixes Gap?'],
      recommendations.map((rec) => [
        pdfSafe(rec.title),
        pdfSafe(rec.rationale),
        money(rec.deltaMinCashMinor),
        money(rec.deltaSeasonEndCashMinor),
        money(rec.deltaOperatingProfitMinor),
        rec.eliminatesShortfall ? 'Yes' : 'No'
      ]),
      {
        fontSize: 8,
        columnStyles: {
          0: { cellWidth: 32 },
          1: { cellWidth: 52 },
          2: { cellWidth: 26, halign: 'right' },
          3: { cellWidth: 28, halign: 'right' },
          4: { cellWidth: 26, halign: 'right' },
          5: { cellWidth: 18, halign: 'center' }
        }
      }
    );
  }

  // ----------------------------------------------------------------------
  // 6. Assumptions, Limitations & Sources
  // ----------------------------------------------------------------------
  sectionTitle('6. Assumptions, Limitations & Sources');
  runTable(
    ['Assumption', 'Value'],
    [
      ['Opening Cash', money(assumptions.openingCashMinor)],
      ['Reserve Target', money(assumptions.contingencyReserveTargetMinor)],
      ['Tyre Cost Multiplier', `${assumptions.tyreCostMultiplierPct}%`],
      ['Travel/Freight Multiplier', `${assumptions.travelFreightMultiplierPct}%`],
      ['Fuel/Spares Multiplier', `${assumptions.fuelSparesMultiplierPct}%`],
      ['Crew Rate Multiplier', `${assumptions.crewRateMultiplierPct}%`],
      ['Sponsor Timing Shift', `${assumptions.sponsorDelayDays} days`],
      ['Primary Sponsor Survival', `${assumptions.primarySponsorSurvivalPct}%`],
      ['Prize Money Multiplier', `${assumptions.prizeMoneyMultiplierPct}%`],
      ['FX Shock', `${assumptions.fxShockPct}%`],
      ['Extra Test Days', `${assumptions.extraTestDays} days at ${money(assumptions.extraTestDayCostMinor)}/day`],
      ['Accident Damage Reserve', money(assumptions.accidentDamageReserveMinor)],
      ['Unexpected Maintenance', money(assumptions.unexpectedMaintenanceMinor)],
      ['Cash Recognition Mode', assumptions.cashRecognitionMode],
      ['As Of Date', assumptions.asOfDate]
    ],
    { columnStyles: { 0: { cellWidth: 62 } } }
  );

  const limitations: string[] = [
    'Profitability (operating revenue less operating expenses) is distinct from liquidity (minimum intra-season cash balance); a profitable season can still breach cash mid-season.',
    `Funding recognition follows the cashRecognitionMode "${assumptions.cashRecognitionMode}"; unreceived amounts are risk-weighted by per-tranche confidence and stressed by sponsor survival, timing shift, prize-money and FX-shock assumptions.`,
    'FX conversions use mid-market reference rates from the Source Registry; commercial bank spreads (typically 0.5%-2.5%) and remittance/card fees are excluded.',
    'Figures tagged illustrative are clearly labelled synthetic educational case-study values, not audited team financials.',
    'Engine totals use deterministic integer minor-unit arithmetic; major-unit figures in this report are presentational conversions.',
    'Scenario shocks (sponsor delay or withdrawal, FX shock, accident and maintenance reserves) are sensitivities for planning, not forecasts.',
    'Provenance tags: sourced = verified public figure with a Source Registry ID; user_entered = operator input; calculated = deterministic engine output; illustrative = labelled synthetic figure.'
  ];
  for (const issue of evaluation.validationIssues) {
    limitations.push(`Validation (${issue.severity}): ${issue.message} [${issue.field}]`);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(31, 41, 55);
  ensureSpace(10);
  doc.text('Limitations', MARGIN, y);
  y += 7;
  doc.setTextColor(0, 0, 0);
  for (const limitation of limitations) {
    paragraph(`• ${limitation}`, 9.5);
  }

  if (SOURCE_REGISTRY.length === 0) {
    paragraph('No sources are registered for this report.');
  } else {
    runTable(
      ['Title', 'Publisher', 'Date', 'URL'],
      SOURCE_REGISTRY.map((source) => [
        pdfSafe(source.title),
        pdfSafe(source.publisher),
        source.publicationDate,
        pdfSafe(source.url)
      ]),
      {
        fontSize: 7.5,
        columnStyles: {
          0: { cellWidth: 46 },
          1: { cellWidth: 26 },
          2: { cellWidth: 20, halign: 'center' },
          3: { cellWidth: 90 }
        }
      }
    );
  }

  paragraph('End of report. Motorsport Season Planner financial model export.', 9.5);
  return doc;
}

export function exportPlanToPdfBytes(
  plan: SeasonPlan,
  evaluation: FinancialEvaluation,
  risks: FinancialRiskItem[],
  recommendations: CalculatedRecommendation[]
): Uint8Array {
  const doc = buildFinancialReportPdf(plan, evaluation, risks, recommendations);
  return new Uint8Array(doc.output('arraybuffer'));
}
