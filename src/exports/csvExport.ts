import type { FinancialEvaluation, SeasonPlan } from '../engine/types';
import { FUNDING_TYPE_LABELS, toMajor } from '../engine/money';

/**
 * RFC 4180 field escaping: fields containing a double quote, comma, CR or LF
 * are enclosed in double quotes, and embedded double quotes are doubled.
 */
function escapeCsvField(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvRow(fields: ReadonlyArray<string | number | null | undefined>): string {
  return fields.map(escapeCsvField).join(',');
}

/** Integer minor units -> plain major-units decimal text (no thousand separators, CSV-safe). */
function majorText(minor: number): string {
  return Number.isFinite(minor) ? toMajor(minor).toFixed(2) : '0.00';
}

function pctText(pct: number): string {
  return Number.isFinite(pct) ? pct.toFixed(1) : '0.0';
}

function yesNo(value: boolean): string {
  return value ? 'Yes' : 'No';
}

/**
 * Generates a complete RFC 4180 CSV report for a season plan:
 * Executive Summary KPIs, Budget Category Breakdown, Revenue & Funding
 * Schedule, and the Date-Aware Cash-Flow Ledger. All monetary values are
 * written in major currency units (e.g. rupees, not paise).
 */
export function generatePlanCsv(plan: SeasonPlan, evaluation: FinancialEvaluation): string {
  const base = plan.baseCurrency;
  const lines: string[] = [];
  const push = (...fields: ReadonlyArray<string | number | null | undefined>) => {
    lines.push(csvRow(fields));
  };
  const blank = () => lines.push('');

  // ---- Document preamble -------------------------------------------------
  push('Motorsport Season Planner - Financial Plan Export');
  push('Plan Name', plan.name);
  push('Description', plan.description);
  push('Championship', plan.championshipName);
  push('Category Tier', plan.categoryTier);
  push('Season Year', plan.seasonYear);
  push('Base Currency', base);
  push('Template Badge', plan.templateBadge);
  push('As Of Date', plan.assumptions.asOfDate);
  push('Cash Recognition Mode', plan.assumptions.cashRecognitionMode);
  push('Amounts Unit', `Major units of ${base} unless a row states another currency`);
  blank();

  // ---- 1. Executive Summary KPIs -----------------------------------------
  push('Executive Summary KPIs');
  push('Metric', 'Value', 'Notes');
  const moneyKpi = (label: string, minor: number, notes = base) =>
    push(label, majorText(minor), notes);
  const pctKpi = (label: string, pct: number) => push(label, pctText(pct), '%');

  moneyKpi('Opening Cash', evaluation.openingCashMinor);
  moneyKpi('Total Season Budget', evaluation.totalSeasonBudgetMinor);
  moneyKpi('Projected OpEx', evaluation.projectedOpexMinor);
  moneyKpi('Projected CapEx', evaluation.projectedCapexMinor);
  moneyKpi('Dedicated Contingency', evaluation.dedicatedContingencyMinor);
  moneyKpi('Actual Paid To Date', evaluation.actualPaidToDateMinor);
  pctKpi('Budget Utilisation %', evaluation.budgetUtilisationPct);
  moneyKpi('Recognized Operating Revenue', evaluation.recognizedOperatingRevenueMinor);
  moneyKpi('Operating Profit', evaluation.operatingProfitMinor);
  moneyKpi('Funding Received', evaluation.funding.receivedMinor);
  moneyKpi('Funding Contracted Committed', evaluation.funding.contractedCommittedMinor);
  moneyKpi('Funding Expected (Risk-Adjusted)', evaluation.funding.expectedRiskAdjustedMinor);
  moneyKpi('Funding Total Projected (Unadjusted)', evaluation.funding.totalProjectedUnadjustedMinor);
  moneyKpi('Outstanding Contracted', evaluation.funding.outstandingContractedMinor);
  moneyKpi('Speculative Uncontracted', evaluation.funding.speculativeUncontractedMinor);
  push('Largest Sponsor', evaluation.funding.largestSponsorName, `${pctText(evaluation.funding.largestSponsorSharePct)}% of risk-adjusted funding`);
  moneyKpi('Total Cash Receipts', evaluation.totalCashReceiptsMinor);
  moneyKpi('Total Cash Payments', evaluation.totalCashPaymentsMinor);
  moneyKpi('Projected Season-End Cash', evaluation.projectedSeasonEndCashMinor);
  moneyKpi('Minimum Cash Balance', evaluation.minimumCashBalanceMinor);
  push('Minimum Cash Date', evaluation.minimumCashDate, base);
  push('Date of First Shortfall', evaluation.dateOfFirstShortfall ?? 'None - solvent full season', base);
  moneyKpi('Peak Funding Gap', evaluation.peakFundingGapMinor);
  moneyKpi('Reserve Target', evaluation.reserveTargetMinor);
  moneyKpi('Reserve-Adjusted Minimum Cash', evaluation.reserveAdjustedMinCashMinor);
  moneyKpi('Additional Capital Required', evaluation.additionalCapitalRequiredMinor);
  push(
    'Financial Runway Days',
    evaluation.financialRunwayDays === null ? 'Full season' : evaluation.financialRunwayDays,
    'Days from as-of date to first shortfall'
  );
  push('Solvent Full Season', yesNo(evaluation.solventFullSeason), '');
  pctKpi('Foreign Currency Exposure %', evaluation.foreignCurrencyExposurePct);
  blank();

  // ---- 2. Budget Category Breakdown --------------------------------------
  push('Budget Category Breakdown');
  push('Category', 'Label', 'Budgeted', 'Actual Paid', 'OpEx', 'CapEx', 'Share %');
  for (const item of evaluation.categoryBreakdown) {
    push(
      item.category,
      item.label,
      majorText(item.budgetedMinor),
      majorText(item.actualPaidMinor),
      majorText(item.opexMinor),
      majorText(item.capexMinor),
      pctText(item.sharePct)
    );
  }
  blank();

  // ---- 3. Revenue & Funding Schedule -------------------------------------
  // Amounts are in each source's original currency (major units); the
  // Currency column identifies the denomination of Amount/Received/Outstanding.
  push('Revenue & Funding Schedule');
  push(
    'Source Name',
    'Counterparty',
    'Type',
    'Status',
    'Currency',
    'Due / Expected Date',
    'Amount',
    'Received',
    'Outstanding',
    'Confidence %',
    'Provenance'
  );
  for (const src of plan.fundingSources) {
    const typeLabel = FUNDING_TYPE_LABELS[src.type] ?? src.type;
    const srcDefaulted = src.status === 'defaulted';
    if (src.tranches && src.tranches.length > 0) {
      for (const tranche of src.tranches) {
        const received = Math.min(
          Math.max(0, Math.round(tranche.receivedMinor)),
          Math.max(0, Math.round(tranche.amountMinor))
        );
        const outstanding =
          srcDefaulted || tranche.status === 'defaulted'
            ? 0
            : Math.max(0, Math.round(tranche.amountMinor)) - received;
        if (received === 0 && outstanding === 0 && (srcDefaulted || tranche.status === 'defaulted')) {
          continue;
        }
        push(
          `${src.name} - ${tranche.label}`,
          src.counterparty,
          typeLabel,
          tranche.status,
          src.currency,
          tranche.dueDate,
          majorText(srcDefaulted || tranche.status === 'defaulted' ? received : tranche.amountMinor),
          majorText(received),
          majorText(outstanding),
          pctText(tranche.confidencePct),
          src.provenance
        );
      }
    } else {
      const received = Math.min(
        Math.max(0, Math.round(src.receivedAmountMinor)),
        Math.max(0, Math.round(src.contractedAmountMinor))
      );
      const outstanding = srcDefaulted
        ? 0
        : Math.max(0, Math.round(src.contractedAmountMinor)) - received;
      if (received === 0 && outstanding === 0 && srcDefaulted) {
        continue;
      }
      push(
        src.name,
        src.counterparty,
        typeLabel,
        src.status,
        src.currency,
        src.expectedDate,
        majorText(srcDefaulted ? received : src.contractedAmountMinor),
        majorText(received),
        majorText(outstanding),
        pctText(src.confidencePct),
        src.provenance
      );
    }
  }
  blank();

  // ---- 4. Date-Aware Cash-Flow Ledger ------------------------------------
  push('Date-Aware Cash-Flow Ledger');
  push(
    'Date',
    'Title',
    'Direction',
    `Amount (${base})`,
    'Original Amount',
    'Original Currency',
    'Category / Source Type',
    'Accounting Class',
    'Certainty Tier',
    'Event',
    'Committed Cash',
    `Running Balance (${base})`,
    'Provenance'
  );
  for (const entry of evaluation.ledger) {
    push(
      entry.date,
      entry.title,
      entry.direction,
      majorText(entry.amountMinor),
      majorText(entry.originalAmountMinor),
      entry.originalCurrency,
      entry.categoryOrSourceType,
      entry.accountingClass,
      entry.certaintyTier ?? '',
      entry.eventName ?? '',
      yesNo(entry.isCommittedCash),
      majorText(entry.runningBalanceMinor),
      entry.provenance
    );
  }

  // RFC 4180 records are CRLF-separated; the final record's line break is optional.
  return lines.join('\r\n');
}
