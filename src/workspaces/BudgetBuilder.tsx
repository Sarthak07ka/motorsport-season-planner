import React, { useEffect, useState } from 'react';
import { PlusCircle, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import type {
  AccountingClass,
  CostBehavior,
  CurrencyCode,
  ExpenseItem,
  FinancialEvaluation,
  SeasonPlan,
  StandardExpenseCategory
} from '../engine/types';
import { EXPENSE_CATEGORY_LABELS, formatMoney, toMajor, toMinor } from '../engine/money';
import { SliderControl } from '../components/SliderControl';
import { ChartCard } from '../components/ChartCard';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

const ALL_CATEGORIES = Object.keys(EXPENSE_CATEGORY_LABELS) as StandardExpenseCategory[];

export interface BudgetBuilderProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
  onUpdatePlan: (updater: (prev: SeasonPlan) => SeasonPlan) => void;
  onUpdateAssumptions: (patch: Partial<SeasonPlan['assumptions']>) => void;
}

export const BudgetBuilder: React.FC<BudgetBuilderProps> = ({
  plan,
  evaluation,
  onUpdatePlan,
  onUpdateAssumptions
}) => {
  const cur = plan.baseCurrency;
  const a = plan.assumptions;

  const [filterCat, setFilterCat] = useState<string>('ALL');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<StandardExpenseCategory>('tyres');
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [behavior, setBehavior] = useState<CostBehavior>('fixed');
  const [accountingClass, setAccountingClass] = useState<AccountingClass>('opex');
  const [amountMajor, setAmountMajor] = useState('25000');
  const [expCurrency, setExpCurrency] = useState<CurrencyCode>(cur);
  const [dueDate, setDueDate] = useState('2026-05-10');
  const [offsetDays, setOffsetDays] = useState('-7');
  const [quantity, setQuantity] = useState('1');
  const [recStart, setRecStart] = useState(`${plan.seasonYear}-02`);
  const [recEnd, setRecEnd] = useState(`${plan.seasonYear}-11`);

  useEffect(() => {
    setExpCurrency(cur);
    setRecStart(`${plan.seasonYear}-02`);
    setRecEnd(`${plan.seasonYear}-11`);
  }, [plan.id, cur, plan.seasonYear]);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amountMajor);
    if (!name.trim() || !Number.isFinite(numeric) || numeric < 0) return;

    const item: ExpenseItem = {
      id: `exp-usr-${Date.now()}`,
      name: name.trim(),
      category,
      customCategoryName:
        category === 'custom' ? customCategoryName.trim() || 'Custom Expense' : undefined,
      behavior,
      accountingClass,
      amountMinor: toMinor(numeric),
      currency: expCurrency,
      quantity: behavior === 'variable' ? Math.max(1, Number(quantity) || 1) : undefined,
      dueDate: behavior === 'fixed' || behavior === 'variable' ? dueDate : undefined,
      recurringStartMonth: behavior === 'recurring' ? recStart : undefined,
      recurringEndMonth: behavior === 'recurring' ? recEnd : undefined,
      recurringDayOfMonth: behavior === 'recurring' ? 1 : undefined,
      eventOffsetDays: behavior === 'event_specific' ? Number(offsetDays) || 0 : undefined,
      appliesToEventTypes: behavior === 'event_specific' ? ['race_weekend'] : undefined,
      nonRefundablePct: 30,
      isDedicatedContingency: category === 'contingency_reserves',
      provenance: 'user_entered'
    };

    onUpdatePlan((prev) => ({
      ...prev,
      customCategories:
        category === 'custom' && customCategoryName.trim() && !prev.customCategories.includes(customCategoryName.trim())
          ? [...prev.customCategories, customCategoryName.trim()]
          : prev.customCategories,
      expenses: [...prev.expenses, item]
    }));
    setName('');
  };

  const visibleExpenses = plan.expenses.filter(
    (item) => filterCat === 'ALL' || item.category === filterCat
  );

  const chartData = evaluation.categoryBreakdown.map((c) => ({
    name: c.label.length > 20 ? `${c.label.slice(0, 18)}…` : c.label,
    Budgeted: toMajor(c.budgetedMinor),
    'Actual Paid': toMajor(c.actualPaidMinor)
  }));

  return (
    <div className="space-y-5">
      {/* Top Accounting Classification Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Total Season Budget</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-paper">
            {formatMoney(evaluation.totalSeasonBudgetMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Operating Expenditure (OpEx)</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-sky-300">
            {formatMoney(evaluation.projectedOpexMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Capital Expenditure (CapEx)</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-violet-300">
            {formatMoney(evaluation.projectedCapexMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Actual Paid To Date</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-emerald-300">
            {formatMoney(evaluation.actualPaidToDateMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Dedicated Contingency</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-amber-300">
            {formatMoney(evaluation.dedicatedContingencyMinor + evaluation.reserveTargetMinor, cur)}
          </div>
        </div>
      </div>

      {/* Interactive Cost Driver Sliders */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <h2 className="mb-3 font-display text-sm font-semibold text-slate-100">
          Cost Driver Sensitivity Sliders
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SliderControl
            id="budget-tyres"
            label="Tyre Price Level"
            min={70}
            max={160}
            step={5}
            value={a.tyreCostMultiplierPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            onChange={(v) => onUpdateAssumptions({ tyreCostMultiplierPct: v })}
          />
          <SliderControl
            id="budget-travel"
            label="Travel, Accomm & Freight"
            min={70}
            max={160}
            step={5}
            value={a.travelFreightMultiplierPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            onChange={(v) => onUpdateAssumptions({ travelFreightMultiplierPct: v })}
          />
          <SliderControl
            id="budget-fuel"
            label="Fuel, Spares & Maint"
            min={70}
            max={160}
            step={5}
            value={a.fuelSparesMultiplierPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            onChange={(v) => onUpdateAssumptions({ fuelSparesMultiplierPct: v })}
          />
          <SliderControl
            id="budget-crew"
            label="Engineering & Mechanics"
            min={70}
            max={160}
            step={5}
            value={a.crewRateMultiplierPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            onChange={(v) => onUpdateAssumptions({ crewRateMultiplierPct: v })}
          />
          <SliderControl
            id="budget-extra-tests"
            label="Extra Private Test Days"
            min={0}
            max={10}
            step={1}
            value={a.extraTestDays}
            defaultValue={0}
            formatValue={(v) => `+${v} days`}
            onChange={(v) => onUpdateAssumptions({ extraTestDays: v })}
          />
        </div>
      </section>

      {/* Add Cost Line Item Form */}
      <form
        onSubmit={handleAddExpense}
        className="rounded-[2px] border border-line bg-ink-2 p-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-signal" />
          <h3 className="font-display text-sm font-semibold text-paper">
            Add Season Cost Line Item (19 Standard Categories + Custom)
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="exp-new-name" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Line Item Description
            </label>
            <input
              id="exp-new-name"
              type="text"
              placeholder="Line item name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="exp-new-cat" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Category
            </label>
            <select
              id="exp-new-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as StandardExpenseCategory)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {EXPENSE_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          {category === 'custom' && (
            <div>
              <label htmlFor="exp-new-custom-cat" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
                Custom Category
              </label>
              <input
                id="exp-new-custom-cat"
                type="text"
                placeholder="Custom category name"
                value={customCategoryName}
                onChange={(e) => setCustomCategoryName(e.target.value)}
                className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
              />
            </div>
          )}
          <div>
            <label htmlFor="exp-new-behavior" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Cost Behavior
            </label>
            <select
              id="exp-new-behavior"
              value={behavior}
              onChange={(e) => setBehavior(e.target.value as CostBehavior)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            >
              <option value="fixed">Fixed (One-Time)</option>
              <option value="recurring">Recurring (Monthly)</option>
              <option value="event_specific">Event-Specific</option>
              <option value="variable">Variable</option>
            </select>
          </div>
          <div>
            <label htmlFor="exp-new-class" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Accounting Class
            </label>
            <select
              id="exp-new-class"
              value={accountingClass}
              onChange={(e) => setAccountingClass(e.target.value as AccountingClass)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            >
              <option value="opex">OpEx</option>
              <option value="capex">CapEx</option>
            </select>
          </div>
          <div>
            <label htmlFor="exp-new-amount" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Amount &amp; Currency
            </label>
            <div className="flex gap-1">
              <select
                aria-label="Expense currency"
                value={expCurrency}
                onChange={(e) => setExpCurrency(e.target.value as CurrencyCode)}
                className="min-h-11 sm:min-h-0 w-20 rounded-[2px] border border-line bg-ink px-1.5 py-1.5 text-xs text-paper"
              >
                <option value="INR">INR</option>
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
              <input
                id="exp-new-amount"
                type="number"
                min="0"
                step="100"
                value={amountMajor}
                onChange={(e) => setAmountMajor(e.target.value)}
                className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 font-mono-num text-xs text-paper"
              />
            </div>
          </div>
          <div>
            <label htmlFor="exp-new-timing" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              {behavior === 'event_specific'
                ? 'Offset Days vs Event'
                : behavior === 'recurring'
                ? 'Monthly Span'
                : behavior === 'variable'
                ? 'Quantity & Due Date'
                : 'Due Date'}
            </label>
            {behavior === 'event_specific' ? (
              <input
                id="exp-new-timing"
                type="number"
                value={offsetDays}
                onChange={(e) => setOffsetDays(e.target.value)}
                placeholder="Offset days"
                title="Days relative to race weekend start (e.g. -7)"
                className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 font-mono-num text-xs text-paper"
              />
            ) : behavior === 'recurring' ? (
              <div className="flex gap-1">
                <input
                  id="exp-new-timing"
                  type="month"
                  aria-label="Recurring start month"
                  value={recStart}
                  onChange={(e) => setRecStart(e.target.value)}
                  className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-1.5 py-1 text-[11px] text-paper"
                />
                <input
                  type="month"
                  aria-label="Recurring end month"
                  value={recEnd}
                  onChange={(e) => setRecEnd(e.target.value)}
                  className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-1.5 py-1 text-[11px] text-paper"
                />
              </div>
            ) : behavior === 'variable' ? (
              <div className="flex gap-1">
                <input
                  id="exp-new-timing"
                  type="number"
                  min="1"
                  aria-label="Variable quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="min-h-11 sm:min-h-0 w-16 rounded-[2px] border border-line bg-ink px-2 py-1.5 font-mono-num text-xs text-paper"
                />
                <input
                  type="date"
                  aria-label="Variable expense due date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
                />
              </div>
            ) : (
              <input
                id="exp-new-timing"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
              />
            )}
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="min-h-11 sm:min-h-0 w-full sm:w-auto rounded-[2px] bg-paper px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-2"
            >
              + Add Line
            </button>
          </div>
        </div>
      </form>

      {/* Editable Cost Ledger */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Editable Season Expense Schedule ({visibleExpenses.length} items)
          </h3>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded border border-slate-700 bg-ink px-2.5 py-1 text-xs text-slate-200"
          >
            <option value="ALL">All Categories</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {EXPENSE_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2 pr-2">Expense Item</th>
                <th className="py-2 pr-2">Category</th>
                <th className="py-2 pr-2">Behavior</th>
                <th className="py-2 pr-2">Class</th>
                <th className="py-2 pr-2">Timing</th>
                <th className="py-2 pr-2 text-right">Unit / Base Amount</th>
                <th className="py-2 pr-2 text-right">Actual Paid</th>
                <th className="py-2 text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {visibleExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-100">{exp.name}</span>
                      <ProvenanceBadge tag={exp.provenance} compact />
                    </div>
                  </td>
                  <td className="py-2 pr-2 text-slate-300">
                    {exp.category === 'custom' && exp.customCategoryName
                      ? exp.customCategoryName
                      : EXPENSE_CATEGORY_LABELS[exp.category]}
                  </td>
                  <td className="py-2 pr-2 capitalize text-slate-400">
                    {exp.behavior.replace('_', ' ')}
                  </td>
                  <td className="py-2 pr-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                        exp.accountingClass === 'capex'
                          ? 'bg-violet-500/20 text-violet-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {exp.accountingClass}
                    </span>
                  </td>
                  <td className="py-2 pr-2 font-mono-num text-[11px] text-slate-400">
                    {exp.behavior === 'event_specific'
                      ? `${exp.eventOffsetDays ?? 0}d rel. event`
                      : exp.behavior === 'recurring'
                      ? `${exp.recurringStartMonth}..${exp.recurringEndMonth}`
                      : exp.dueDate ?? plan.assumptions.asOfDate}
                  </td>
                  <td className="py-2 pr-2 text-right">
                    <input
                      type="number"
                      min="0"
                      value={toMajor(exp.amountMinor)}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdatePlan((prev) => ({
                          ...prev,
                          expenses: prev.expenses.map((it) =>
                            it.id === exp.id
                              ? { ...it, amountMinor: toMinor(val), provenance: 'user_entered' }
                              : it
                          )
                        }));
                      }}
                      className="w-28 rounded border border-slate-700 bg-ink px-2 py-1 text-right font-mono-num text-xs text-slate-100"
                    />
                    <span className="ml-1 text-[10px] text-slate-500">{exp.currency}</span>
                  </td>
                  <td className="py-2 pr-2 text-right">
                    <input
                      type="number"
                      min="0"
                      value={toMajor(exp.actualPaidMinor ?? 0)}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value) || 0);
                        onUpdatePlan((prev) => ({
                          ...prev,
                          expenses: prev.expenses.map((it) =>
                            it.id === exp.id ? { ...it, actualPaidMinor: toMinor(val) } : it
                          )
                        }));
                      }}
                      className="w-24 rounded border border-slate-700 bg-ink px-2 py-1 text-right font-mono-num text-xs text-emerald-300"
                    />
                  </td>
                  <td className="py-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePlan((prev) => ({
                          ...prev,
                          expenses: prev.expenses.filter((it) => it.id !== exp.id)
                        }))
                      }
                      aria-label={`Delete ${exp.name}`}
                      className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ChartCard
        title="Budgeted vs. Actual Paid by Category"
        questionAnswered="How does projected full-season spend compare against actual cash disbursed to date across categories?"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height={288}>
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 6, bottom: 32 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="name"
                angle={-20}
                textAnchor="end"
                height={54}
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                stroke="#334155"
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                stroke="#334155"
                tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                formatter={(v: number, name: string) => [formatMoney(toMinor(v), cur), name]}
              />
              <Bar dataKey="Budgeted" fill="#38bdf8" radius={[3, 3, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="Actual Paid" fill="#10b981" radius={[3, 3, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
};
