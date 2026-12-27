import type {
  CalendarEvent,
  CashLedgerEntry,
  CashPeriodSummary,
  ExpenseItem,
  FundingSource,
  SeasonPlan
} from './types';
import { convertMinorToBase, scaleMinorByPct } from './money';
import { isValidIsoDate } from './validation';

export function addDaysIso(isoDate: string, deltaDays: number): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + Math.round(deltaDays)));
  return utc.toISOString().slice(0, 10);
}

export function daysBetweenIso(startIso: string, endIso: string): number {
  if (!isValidIsoDate(startIso) || !isValidIsoDate(endIso)) return 0;
  const t1 = Date.parse(`${startIso}T00:00:00Z`);
  const t2 = Date.parse(`${endIso}T00:00:00Z`);
  return Math.round((t2 - t1) / 86_400_000);
}

export function listMonthsBetween(startYm: string, endYm: string): string[] {
  if (!/^\d{4}-\d{2}$/.test(startYm) || !/^\d{4}-\d{2}$/.test(endYm)) return [];
  const [sy, sm] = startYm.split('-').map(Number);
  const [ey, em] = endYm.split('-').map(Number);
  const out: string[] = [];
  let y = sy;
  let m = sm;
  let guard = 0;
  while ((y < ey || (y === ey && m <= em)) && guard < 120) {
    out.push(`${y}-${String(m).padStart(2, '0')}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
    guard += 1;
  }
  return out;
}

function getExpenseMultiplierPct(expense: ExpenseItem, plan: SeasonPlan): number {
  const a = plan.assumptions;
  if (expense.category === 'tyres') return a.tyreCostMultiplierPct;
  if (
    expense.category === 'travel' ||
    expense.category === 'accommodation' ||
    expense.category === 'freight'
  ) {
    return a.travelFreightMultiplierPct;
  }
  if (
    expense.category === 'fuel' ||
    expense.category === 'spare_parts' ||
    expense.category === 'maintenance'
  ) {
    return a.fuelSparesMultiplierPct;
  }
  if (expense.category === 'engineering' || expense.category === 'mechanics') {
    return a.crewRateMultiplierPct;
  }
  return 100;
}

export function expandExpenseEntries(
  plan: SeasonPlan
): Array<Omit<CashLedgerEntry, 'runningBalanceMinor'>> {
  const entries: Array<Omit<CashLedgerEntry, 'runningBalanceMinor'>> = [];
  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const includedEvents = [...plan.events]
    .filter((e) => e.included)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  for (const exp of plan.expenses) {
    const safeAmount = Math.max(0, Math.round(exp.amountMinor));
    const mult = Math.max(0, getExpenseMultiplierPct(exp, plan));
    const catLabel =
      exp.category === 'custom' && exp.customCategoryName ? exp.customCategoryName : exp.category;

    if (exp.behavior === 'fixed' || exp.behavior === 'variable') {
      const qty = exp.behavior === 'variable' ? Math.max(0, exp.quantity ?? 1) : 1;
      const origMinor = Math.round(scaleMinorByPct(safeAmount, mult) * qty);
      const baseMinor = convertMinorToBase(
        origMinor,
        exp.currency,
        plan.baseCurrency,
        plan.fxRatesToBase,
        plan.assumptions.fxShockPct
      );
      const date = isValidIsoDate(exp.dueDate) ? exp.dueDate : asOf;
      entries.push({
        id: `out-${exp.id}`,
        date,
        title: exp.name,
        direction: 'outflow',
        amountMinor: baseMinor,
        originalAmountMinor: origMinor,
        originalCurrency: exp.currency,
        categoryOrSourceType: catLabel,
        accountingClass: exp.accountingClass,
        sourceItemId: exp.id,
        isCommittedCash: true,
        provenance: exp.provenance
      });
    } else if (exp.behavior === 'recurring') {
      const startYm = exp.recurringStartMonth ?? asOf.slice(0, 7);
      const endYm = exp.recurringEndMonth ?? `${plan.seasonYear}-11`;
      const day = Math.min(28, Math.max(1, Math.round(exp.recurringDayOfMonth ?? 1)));
      const months = listMonthsBetween(startYm, endYm);
      for (const ym of months) {
        const origMinor = scaleMinorByPct(safeAmount, mult);
        const baseMinor = convertMinorToBase(
          origMinor,
          exp.currency,
          plan.baseCurrency,
          plan.fxRatesToBase,
          plan.assumptions.fxShockPct
        );
        entries.push({
          id: `out-${exp.id}-${ym}`,
          date: `${ym}-${String(day).padStart(2, '0')}`,
          title: `${exp.name} (${ym})`,
          direction: 'outflow',
          amountMinor: baseMinor,
          originalAmountMinor: origMinor,
          originalCurrency: exp.currency,
          categoryOrSourceType: catLabel,
          accountingClass: exp.accountingClass,
          sourceItemId: exp.id,
          isCommittedCash: true,
          provenance: exp.provenance
        });
      }
    } else if (exp.behavior === 'event_specific') {
      const allowedTypes = exp.appliesToEventTypes ?? ['race_weekend'];
      for (const evt of includedEvents) {
        if (!allowedTypes.includes(evt.eventType)) continue;
        const offset = Math.round(exp.eventOffsetDays ?? 0);
        const rawDate = isValidIsoDate(evt.startDate) ? addDaysIso(evt.startDate, offset) : asOf;
        const date = rawDate < asOf ? asOf : rawDate;
        const scaled = scaleMinorByPct(safeAmount, mult);
        const origMinor = evt.cancelled
          ? scaleMinorByPct(scaled, Math.max(0, Math.min(100, exp.nonRefundablePct ?? 0)))
          : scaled;
        if (origMinor === 0) continue;
        const baseMinor = convertMinorToBase(
          origMinor,
          exp.currency,
          plan.baseCurrency,
          plan.fxRatesToBase,
          plan.assumptions.fxShockPct
        );
        entries.push({
          id: `out-${exp.id}-${evt.id}`,
          date,
          title: evt.cancelled ? `${exp.name} [Cancelled Non-Ref] — ${evt.name}` : `${exp.name} — ${evt.name}`,
          direction: 'outflow',
          amountMinor: baseMinor,
          originalAmountMinor: origMinor,
          originalCurrency: exp.currency,
          categoryOrSourceType: catLabel,
          accountingClass: exp.accountingClass,
          eventId: evt.id,
          eventName: evt.name,
          sourceItemId: exp.id,
          isCommittedCash: true,
          provenance: exp.provenance
        });
      }
    }
  }

  // Event-level extra operational overrides
  for (const evt of includedEvents) {
    if (!evt.cancelled && evt.extraOpsCostMinor && evt.extraOpsCostMinor > 0) {
      const amt = Math.round(evt.extraOpsCostMinor);
      entries.push({
        id: `out-evt-extra-${evt.id}`,
        date: isValidIsoDate(evt.startDate) ? evt.startDate : asOf,
        title: `Event Extra Ops — ${evt.name}`,
        direction: 'outflow',
        amountMinor: amt,
        originalAmountMinor: amt,
        originalCurrency: plan.baseCurrency,
        categoryOrSourceType: 'administration',
        accountingClass: 'opex',
        eventId: evt.id,
        eventName: evt.name,
        sourceItemId: evt.id,
        isCommittedCash: true,
        provenance: evt.provenance
      });
    }
  }

  // Scenario assumption injections: Extra Testing, Accident Shock, Unexpected Maintenance
  const firstRaceDate =
    includedEvents.find((e) => !e.cancelled && e.eventType === 'race_weekend')?.startDate ??
    addDaysIso(asOf, 45);
  const midSeasonDate =
    includedEvents[Math.floor(includedEvents.length / 2)]?.startDate ?? addDaysIso(asOf, 140);

  if (plan.assumptions.extraTestDays > 0 && plan.assumptions.extraTestDayCostMinor > 0) {
    const amt = Math.round(
      plan.assumptions.extraTestDays * plan.assumptions.extraTestDayCostMinor
    );
    entries.push({
      id: 'out-scenario-extra-testing',
      date: addDaysIso(firstRaceDate, -10) >= asOf ? addDaysIso(firstRaceDate, -10) : asOf,
      title: `Scenario Extra Testing (${plan.assumptions.extraTestDays} days)`,
      direction: 'outflow',
      amountMinor: amt,
      originalAmountMinor: amt,
      originalCurrency: plan.baseCurrency,
      categoryOrSourceType: 'testing',
      accountingClass: 'opex',
      sourceItemId: 'scenario-extra-testing',
      isCommittedCash: true,
      provenance: 'calculated'
    });
  }

  if (plan.assumptions.accidentDamageReserveMinor > 0) {
    const amt = Math.round(plan.assumptions.accidentDamageReserveMinor);
    entries.push({
      id: 'out-scenario-accident-shock',
      date: isValidIsoDate(plan.assumptions.accidentShockDate)
        ? plan.assumptions.accidentShockDate
        : midSeasonDate,
      title: 'Scenario Accident Damage Shock',
      direction: 'outflow',
      amountMinor: amt,
      originalAmountMinor: amt,
      originalCurrency: plan.baseCurrency,
      categoryOrSourceType: 'accident_damage',
      accountingClass: 'opex',
      sourceItemId: 'scenario-accident-shock',
      isCommittedCash: true,
      provenance: 'calculated'
    });
  }

  if (plan.assumptions.unexpectedMaintenanceMinor > 0) {
    const amt = Math.round(plan.assumptions.unexpectedMaintenanceMinor);
    entries.push({
      id: 'out-scenario-unexpected-maint',
      date: isValidIsoDate(plan.assumptions.unexpectedMaintenanceDate)
        ? plan.assumptions.unexpectedMaintenanceDate
        : addDaysIso(midSeasonDate, 14),
      title: 'Scenario Unexpected Maintenance / Rebuild',
      direction: 'outflow',
      amountMinor: amt,
      originalAmountMinor: amt,
      originalCurrency: plan.baseCurrency,
      categoryOrSourceType: 'maintenance',
      accountingClass: 'opex',
      sourceItemId: 'scenario-unexpected-maint',
      isCommittedCash: true,
      provenance: 'calculated'
    });
  }

  return entries;
}

export function findPrimarySponsorId(
  sources: FundingSource[],
  baseCurrency: SeasonPlan['baseCurrency'] = 'INR',
  fxRatesToBase: SeasonPlan['fxRatesToBase'] = { INR: 1, GBP: 1, EUR: 1, USD: 1 }
): string | null {
  const sponsors = sources.filter((s) => s.type === 'sponsorship' && s.status !== 'defaulted');
  if (sponsors.length === 0) return null;
  const committed = sponsors.filter((s) => s.isCommitted && s.status !== 'pledged_uncontracted');
  const pool = committed.length > 0 ? committed : sponsors;
  return pool.reduce((best, cur) => {
    const curBase = convertMinorToBase(cur.contractedAmountMinor, cur.currency, baseCurrency, fxRatesToBase, 0);
    const bestBase = convertMinorToBase(best.contractedAmountMinor, best.currency, baseCurrency, fxRatesToBase, 0);
    return curBase > bestBase ? cur : best;
  }).id;
}

export function expandFundingEntries(
  plan: SeasonPlan
): Array<Omit<CashLedgerEntry, 'runningBalanceMinor'>> {
  const entries: Array<Omit<CashLedgerEntry, 'runningBalanceMinor'>> = [];
  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const primarySponsorId = findPrimarySponsorId(
    plan.fundingSources,
    plan.baseCurrency,
    plan.fxRatesToBase
  );
  const mode = plan.assumptions.cashRecognitionMode;

  for (const src of plan.fundingSources) {
    const isSourceDefaulted = src.status === 'defaulted';
    const isPrimarySponsor = src.id === primarySponsorId;
    const survivalPct = isPrimarySponsor
      ? Math.max(0, Math.min(100, plan.assumptions.primarySponsorSurvivalPct))
      : 100;
    const prizeMult = src.type === 'prize_money' ? Math.max(0, plan.assumptions.prizeMoneyMultiplierPct) : 100;

    const pushInflow = (
      id: string,
      title: string,
      date: string,
      origMinor: number,
      certaintyTier: CashLedgerEntry['certaintyTier'],
      isCommittedCash: boolean
    ) => {
      if (origMinor <= 0) return;
      const baseMinor = convertMinorToBase(
        origMinor,
        src.currency,
        plan.baseCurrency,
        plan.fxRatesToBase,
        plan.assumptions.fxShockPct
      );
      entries.push({
        id,
        date,
        title,
        direction: 'inflow',
        amountMinor: baseMinor,
        originalAmountMinor: origMinor,
        originalCurrency: src.currency,
        categoryOrSourceType: src.type,
        accountingClass: 'funding',
        certaintyTier,
        sourceItemId: src.id,
        isCommittedCash,
        provenance: src.provenance
      });
    };

    if (src.tranches && src.tranches.length > 0) {
      for (const tr of src.tranches) {
        const baseTrDate = isValidIsoDate(tr.dueDate) ? tr.dueDate : asOf;
        const trAmount = Math.max(0, Math.round(tr.amountMinor));
        const received = Math.min(trAmount, Math.max(0, Math.round(tr.receivedMinor)));
        let outstanding = isSourceDefaulted || tr.status === 'defaulted' ? 0 : Math.max(0, trAmount - received);
        outstanding = scaleMinorByPct(outstanding, survivalPct);
        outstanding = scaleMinorByPct(outstanding, prizeMult);

        if (received > 0) {
          pushInflow(
            `in-${src.id}-${tr.id}-rec`,
            `${src.name} — ${tr.label} (Received)`,
            baseTrDate,
            received,
            'received',
            true
          );
        }

        if (outstanding > 0) {
          const shift = src.type === 'sponsorship' ? Math.round(plan.assumptions.sponsorDelayDays) : 0;
          const shifted = addDaysIso(baseTrDate, shift);
          const effectiveDate = shifted < asOf ? asOf : shifted;
          const isContracted = src.isCommitted && tr.status !== 'pledged_uncontracted';
          const conf = Math.max(0, Math.min(100, tr.confidencePct));

          let recognized = 0;
          if (mode === 'contracted_only') {
            recognized = isContracted ? outstanding : 0;
          } else if (mode === 'risk_adjusted') {
            recognized = scaleMinorByPct(outstanding, conf);
          } else {
            recognized = outstanding;
          }

          const tier: CashLedgerEntry['certaintyTier'] = isContracted
            ? conf >= 95
              ? 'contracted'
              : 'expected'
            : 'speculative';

          pushInflow(
            `in-${src.id}-${tr.id}-out`,
            `${src.name} — ${tr.label}`,
            effectiveDate,
            recognized,
            tier,
            isContracted
          );
        }
      }
    } else {
      const baseDate = isValidIsoDate(src.expectedDate) ? src.expectedDate : asOf;
      const contracted = Math.max(0, Math.round(src.contractedAmountMinor));
      const received = Math.min(contracted, Math.max(0, Math.round(src.receivedAmountMinor)));
      let outstanding = isSourceDefaulted ? 0 : Math.max(0, contracted - received);
      outstanding = scaleMinorByPct(outstanding, survivalPct);
      outstanding = scaleMinorByPct(outstanding, prizeMult);

      if (received > 0) {
        const recDate = isValidIsoDate(src.receivedDate) ? src.receivedDate : baseDate;
        pushInflow(
          `in-${src.id}-rec`,
          `${src.name} (Received)`,
          recDate,
          received,
          'received',
          true
        );
      }

      if (outstanding > 0) {
        const shift = src.type === 'sponsorship' ? Math.round(plan.assumptions.sponsorDelayDays) : 0;
        const shifted = addDaysIso(baseDate, shift);
        const effectiveDate = shifted < asOf ? asOf : shifted;
        const isContracted = src.isCommitted && src.status !== 'pledged_uncontracted';
        const conf = Math.max(0, Math.min(100, src.confidencePct));

        let recognized = 0;
        if (mode === 'contracted_only') {
          recognized = isContracted ? outstanding : 0;
        } else if (mode === 'risk_adjusted') {
          recognized = scaleMinorByPct(outstanding, conf);
        } else {
          recognized = outstanding;
        }

        const tier: CashLedgerEntry['certaintyTier'] = isContracted
          ? conf >= 95
            ? 'contracted'
            : 'expected'
          : 'speculative';

        pushInflow(
          `in-${src.id}-out`,
          src.name,
          effectiveDate,
          recognized,
          tier,
          isContracted
        );
      }
    }
  }

  return entries;
}

export function buildRunningLedger(plan: SeasonPlan): {
  ledger: CashLedgerEntry[];
  minimumCashBalanceMinor: number;
  minimumCashDate: string;
  dateOfFirstShortfall: string | null;
  closingCashMinor: number;
} {
  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const rawEntries = [...expandFundingEntries(plan), ...expandExpenseEntries(plan)];

  rawEntries.sort((a, b) => {
    const cmp = a.date.localeCompare(b.date);
    if (cmp !== 0) return cmp;
    if (a.direction !== b.direction) return a.direction === 'inflow' ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  let balance = Math.round(plan.assumptions.openingCashMinor);
  let minBalance = balance;
  let minDate = asOf;
  let firstShortfallDate: string | null = balance < 0 ? asOf : null;

  const ledger: CashLedgerEntry[] = [];
  for (let i = 0; i < rawEntries.length; i++) {
    const item = rawEntries[i];
    balance += item.direction === 'inflow' ? item.amountMinor : -item.amountMinor;
    ledger.push({
      ...item,
      runningBalanceMinor: balance
    });

    const isEndOfDate = i === rawEntries.length - 1 || rawEntries[i + 1].date !== item.date;
    if (isEndOfDate) {
      if (balance < minBalance) {
        minBalance = balance;
        minDate = item.date;
      }
      if (firstShortfallDate === null && balance < 0) {
        firstShortfallDate = item.date;
      }
    }
  }

  return {
    ledger,
    minimumCashBalanceMinor: minBalance,
    minimumCashDate: minDate,
    dateOfFirstShortfall: firstShortfallDate,
    closingCashMinor: balance
  };
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function isoWeekStart(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay(); // 0 Sun..6 Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setUTCDate(dt.getUTCDate() + diffToMon);
  return dt.toISOString().slice(0, 10);
}

export function aggregateMonthlyCashFlow(
  plan: SeasonPlan,
  ledger: CashLedgerEntry[]
): CashPeriodSummary[] {
  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const reserve = Math.round(plan.assumptions.contingencyReserveTargetMinor);
  const startYm = asOf.slice(0, 7);
  const lastDate = ledger.length > 0 ? ledger[ledger.length - 1].date : `${plan.seasonYear}-11-30`;
  const endYm = lastDate.slice(0, 7) >= startYm ? lastDate.slice(0, 7) : startYm;
  const months = listMonthsBetween(startYm, endYm);

  const byMonth = new Map<string, { inflows: number; outflows: number }>();
  for (const m of months) byMonth.set(m, { inflows: 0, outflows: 0 });

  for (const entry of ledger) {
    const ym = entry.date.slice(0, 7);
    if (!byMonth.has(ym)) byMonth.set(ym, { inflows: 0, outflows: 0 });
    const bucket = byMonth.get(ym)!;
    if (entry.direction === 'inflow') bucket.inflows += entry.amountMinor;
    else bucket.outflows += entry.amountMinor;
  }

  const orderedMonths = Array.from(byMonth.keys()).sort();
  let running = Math.round(plan.assumptions.openingCashMinor);
  let cumNet = 0;
  return orderedMonths.map((ym) => {
    const bucket = byMonth.get(ym)!;
    const open = running;
    const net = bucket.inflows - bucket.outflows;
    running = open + net;
    cumNet += net;
    const [yy, mm] = ym.split('-').map(Number);
    const monthEnd = new Date(Date.UTC(yy, mm, 0)).toISOString().slice(0, 10);
    return {
      periodKey: ym,
      label: monthLabel(ym),
      startDate: `${ym}-01`,
      endDate: monthEnd,
      openingCashMinor: open,
      receiptsMinor: bucket.inflows,
      paymentsMinor: bucket.outflows,
      netMovementMinor: net,
      closingCashMinor: running,
      cumulativeNetFlowMinor: cumNet,
      reserveAdjustedClosingMinor: running - reserve
    };
  });
}

export function aggregateWeeklyCashFlow(
  plan: SeasonPlan,
  ledger: CashLedgerEntry[]
): CashPeriodSummary[] {
  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const reserve = Math.round(plan.assumptions.contingencyReserveTargetMinor);
  const firstWeek = isoWeekStart(asOf);
  const lastDate = ledger.length > 0 ? ledger[ledger.length - 1].date : addDaysIso(asOf, 280);
  const lastWeek = isoWeekStart(lastDate);

  const buckets = new Map<string, { inflows: number; outflows: number }>();
  let cursor = firstWeek;
  let guard = 0;
  while (cursor <= lastWeek && guard < 120) {
    buckets.set(cursor, { inflows: 0, outflows: 0 });
    cursor = addDaysIso(cursor, 7);
    guard += 1;
  }

  for (const entry of ledger) {
    const wk = isoWeekStart(entry.date);
    if (!buckets.has(wk)) buckets.set(wk, { inflows: 0, outflows: 0 });
    const b = buckets.get(wk)!;
    if (entry.direction === 'inflow') b.inflows += entry.amountMinor;
    else b.outflows += entry.amountMinor;
  }

  const orderedWeeks = Array.from(buckets.keys()).sort();
  let running = Math.round(plan.assumptions.openingCashMinor);
  let cumNet = 0;
  return orderedWeeks.map((wk, idx) => {
    const b = buckets.get(wk)!;
    const open = running;
    const net = b.inflows - b.outflows;
    running = open + net;
    cumNet += net;
    return {
      periodKey: wk,
      label: `W${idx + 1} (${wk.slice(5)})`,
      startDate: wk,
      endDate: addDaysIso(wk, 6),
      openingCashMinor: open,
      receiptsMinor: b.inflows,
      paymentsMinor: b.outflows,
      netMovementMinor: net,
      closingCashMinor: running,
      cumulativeNetFlowMinor: cumNet,
      reserveAdjustedClosingMinor: running - reserve
    };
  });
}

export function aggregateEventCashFlow(
  plan: SeasonPlan,
  ledger: CashLedgerEntry[]
): CashPeriodSummary[] {
  const asOf = isValidIsoDate(plan.assumptions.asOfDate) ? plan.assumptions.asOfDate : '2026-01-10';
  const reserve = Math.round(plan.assumptions.contingencyReserveTargetMinor);
  const includedEvents: CalendarEvent[] = [...plan.events]
    .filter((e) => e.included)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (includedEvents.length === 0) {
    return aggregateMonthlyCashFlow(plan, ledger);
  }

  const windows: Array<{ key: string; label: string; startDate: string; endDate: string }> = [];
  windows.push({
    key: 'pre-season',
    label: 'Pre-Season Mobilisation',
    startDate: '0000-01-01',
    endDate: addDaysIso(includedEvents[0].startDate, -15)
  });

  for (let i = 0; i < includedEvents.length; i++) {
    const evt = includedEvents[i];
    const nextEvt = includedEvents[i + 1];
    const start = i === 0 ? addDaysIso(evt.startDate, -14) : addDaysIso(windows[windows.length - 1].endDate, 1);
    const end = nextEvt ? addDaysIso(nextEvt.startDate, -15) : '9999-12-31';
    windows.push({
      key: evt.id,
      label: evt.roundNumber === 0 ? evt.name : `R${evt.roundNumber}: ${evt.circuit}`,
      startDate: start,
      endDate: end >= start ? end : start
    });
  }

  let running = Math.round(plan.assumptions.openingCashMinor);
  let cumNet = 0;
  return windows.map((w, idx) => {
    const matching = ledger.filter((tx) => {
      if (idx === windows.length - 1) return tx.date >= w.startDate;
      return tx.date >= w.startDate && tx.date <= w.endDate;
    });
    const inflows = matching
      .filter((m) => m.direction === 'inflow')
      .reduce((s, m) => s + m.amountMinor, 0);
    const outflows = matching
      .filter((m) => m.direction === 'outflow')
      .reduce((s, m) => s + m.amountMinor, 0);
    const open = running;
    const net = inflows - outflows;
    running = open + net;
    cumNet += net;
    return {
      periodKey: w.key,
      label: w.label,
      startDate: w.startDate === '0000-01-01' ? asOf : w.startDate,
      endDate: w.endDate === '9999-12-31' ? (ledger[ledger.length - 1]?.date ?? asOf) : w.endDate,
      openingCashMinor: open,
      receiptsMinor: inflows,
      paymentsMinor: outflows,
      netMovementMinor: net,
      closingCashMinor: running,
      cumulativeNetFlowMinor: cumNet,
      reserveAdjustedClosingMinor: running - reserve
    };
  });
}
