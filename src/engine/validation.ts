import type { SeasonPlan, ValidationIssue } from './types';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !ISO_DATE_RE.test(value)) return false;
  const parsed = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  return (
    check.getUTCFullYear() === y &&
    check.getUTCMonth() === m - 1 &&
    check.getUTCDate() === d
  );
}

export function validateSeasonPlan(plan: SeasonPlan): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!isValidIsoDate(plan.assumptions.asOfDate)) {
    issues.push({
      id: 'val-asof-date',
      severity: 'error',
      field: 'assumptions.asOfDate',
      message: `Invalid season as-of date "${plan.assumptions.asOfDate}". Expected YYYY-MM-DD.`
    });
  }

  for (const curr of ['INR', 'GBP', 'EUR', 'USD'] as const) {
    const rate = plan.fxRatesToBase[curr];
    if (!Number.isFinite(rate) || rate <= 0) {
      issues.push({
        id: `val-fx-${curr}`,
        severity: 'error',
        field: `fxRatesToBase.${curr}`,
        message: `Exchange rate for ${curr} must be a positive finite number.`
      });
    }
  }

  const eventIds = new Set<string>();
  const activeEvents = plan.events.filter((e) => e.included && !e.cancelled);
  if (plan.events.length === 0 || activeEvents.length === 0) {
    issues.push({
      id: 'val-no-active-events',
      severity: 'warning',
      field: 'events',
      message: 'No active race or test events are included on the current calendar.'
    });
  }

  for (const evt of plan.events) {
    if (eventIds.has(evt.id)) {
      issues.push({
        id: `val-dup-evt-${evt.id}`,
        severity: 'error',
        field: 'events',
        message: `Duplicate event ID detected: ${evt.id}`
      });
    }
    eventIds.add(evt.id);

    if (!isValidIsoDate(evt.startDate) || !isValidIsoDate(evt.endDate)) {
      issues.push({
        id: `val-evt-date-${evt.id}`,
        severity: 'error',
        field: `events.${evt.id}`,
        message: `Event "${evt.name}" has an invalid start or end date.`
      });
    } else if (evt.endDate < evt.startDate) {
      issues.push({
        id: `val-evt-order-${evt.id}`,
        severity: 'warning',
        field: `events.${evt.id}`,
        message: `Event "${evt.name}" ends before its start date.`
      });
    }
  }

  const expIds = new Set<string>();
  const expSignatures = new Set<string>();

  for (const exp of plan.expenses) {
    if (expIds.has(exp.id)) {
      issues.push({
        id: `val-dup-exp-${exp.id}`,
        severity: 'error',
        field: 'expenses',
        message: `Duplicate expense ID detected: ${exp.id}`
      });
    }
    expIds.add(exp.id);

    if (!Number.isFinite(exp.amountMinor) || exp.amountMinor < 0) {
      issues.push({
        id: `val-neg-exp-${exp.id}`,
        severity: 'error',
        field: `expenses.${exp.id}`,
        message: `Expense "${exp.name}" cannot have a negative or non-finite amount.`
      });
    }

    if (exp.amountMinor > 10_000_000_000) {
      issues.push({
        id: `val-extreme-exp-${exp.id}`,
        severity: 'warning',
        field: `expenses.${exp.id}`,
        message: `Expense "${exp.name}" exceeds 100M major currency units — verify scale.`
      });
    }

    if (exp.behavior === 'fixed' && exp.dueDate && !isValidIsoDate(exp.dueDate)) {
      issues.push({
        id: `val-exp-date-${exp.id}`,
        severity: 'error',
        field: `expenses.${exp.id}.dueDate`,
        message: `Expense "${exp.name}" has invalid due date "${exp.dueDate}".`
      });
    }

    const sig = `${exp.name.trim().toLowerCase()}|${exp.behavior}|${exp.dueDate ?? ''}|${exp.amountMinor}|${exp.currency}`;
    if (expSignatures.has(sig)) {
      issues.push({
        id: `val-dup-tx-exp-${exp.id}`,
        severity: 'warning',
        field: `expenses.${exp.id}`,
        message: `Potential duplicate expense transaction: "${exp.name}" matches an existing line item.`
      });
    }
    expSignatures.add(sig);
  }

  const fundIds = new Set<string>();
  const fundSignatures = new Set<string>();
  let totalExpectedBaseCheck = 0;

  for (const src of plan.fundingSources) {
    if (fundIds.has(src.id)) {
      issues.push({
        id: `val-dup-fund-${src.id}`,
        severity: 'error',
        field: 'fundingSources',
        message: `Duplicate funding source ID detected: ${src.id}`
      });
    }
    fundIds.add(src.id);

    if (!Number.isFinite(src.contractedAmountMinor) || src.contractedAmountMinor < 0) {
      issues.push({
        id: `val-neg-fund-${src.id}`,
        severity: 'error',
        field: `fundingSources.${src.id}`,
        message: `Funding source "${src.name}" has invalid contracted amount.`
      });
    }
    if (src.receivedAmountMinor > src.contractedAmountMinor && src.contractedAmountMinor > 0) {
      issues.push({
        id: `val-overpaid-fund-${src.id}`,
        severity: 'warning',
        field: `fundingSources.${src.id}`,
        message: `Funding source "${src.name}" shows received cash exceeding contracted amount.`
      });
    }
    if (src.confidencePct < 0 || src.confidencePct > 100 || !Number.isFinite(src.confidencePct)) {
      issues.push({
        id: `val-conf-fund-${src.id}`,
        severity: 'error',
        field: `fundingSources.${src.id}.confidencePct`,
        message: `Confidence percentage for "${src.name}" must be between 0% and 100%.`
      });
    }
    if (!isValidIsoDate(src.expectedDate)) {
      issues.push({
        id: `val-date-fund-${src.id}`,
        severity: 'error',
        field: `fundingSources.${src.id}.expectedDate`,
        message: `Funding source "${src.name}" has invalid expected date "${src.expectedDate}".`
      });
    }

    const sig = `${src.name.trim().toLowerCase()}|${src.expectedDate}|${src.contractedAmountMinor}|${src.currency}`;
    if (fundSignatures.has(sig)) {
      issues.push({
        id: `val-dup-tx-fund-${src.id}`,
        severity: 'warning',
        field: `fundingSources.${src.id}`,
        message: `Potential duplicate funding transaction: "${src.name}".`
      });
    }
    fundSignatures.add(sig);

    if (src.status !== 'defaulted') {
      totalExpectedBaseCheck += src.contractedAmountMinor;
    }
  }

  if (totalExpectedBaseCheck === 0) {
    issues.push({
      id: 'val-zero-revenue',
      severity: 'warning',
      field: 'fundingSources',
      message: 'Zero active funding or revenue recorded — program relies 100% on opening cash.'
    });
  }

  return issues;
}
