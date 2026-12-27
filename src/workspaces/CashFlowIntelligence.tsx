import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import type { FinancialEvaluation, SeasonPlan } from '../engine/types';
import { formatMoney, toMajor, toMinor } from '../engine/money';
import { ChartCard } from '../components/ChartCard';
import { MetricCard } from '../components/MetricCard';

type Granularity = 'weekly' | 'monthly' | 'event';

export interface CashFlowIntelligenceProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
}

export const CashFlowIntelligence: React.FC<CashFlowIntelligenceProps> = ({
  plan,
  evaluation
}) => {
  const [granularity, setGranularity] = useState<Granularity>('monthly');
  const [txFilter, setTxFilter] = useState<'all' | 'inflow' | 'outflow'>('all');
  const [search, setSearch] = useState('');
  const cur = plan.baseCurrency;

  const periods =
    granularity === 'weekly'
      ? evaluation.weeklyCashFlow
      : granularity === 'monthly'
      ? evaluation.monthlyCashFlow
      : evaluation.eventCashFlow;

  const chartData = periods.map((p) => ({
    label: p.label,
    receipts: toMajor(p.receiptsMinor),
    payments: toMajor(p.paymentsMinor),
    closing: toMajor(p.closingCashMinor),
    reserveAdj: toMajor(p.reserveAdjustedClosingMinor)
  }));

  const filteredLedger = evaluation.ledger.filter((tx) => {
    if (txFilter !== 'all' && tx.direction !== txFilter) return false;
    if (search.trim() && !tx.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Liquidity KPI Bar */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MetricCard
          label="Opening Cash"
          value={formatMoney(evaluation.openingCashMinor, cur)}
          meaning="Starting cash balance at season inception."
          formula="Plan Opening Balance"
          provenance="user_entered"
        />
        <MetricCard
          label="Minimum Cash Balance"
          value={formatMoney(evaluation.minimumCashBalanceMinor, cur)}
          sublabel={`On ${evaluation.minimumCashDate}`}
          tone={evaluation.minimumCashBalanceMinor < 0 ? 'negative' : 'positive'}
          meaning="Lowest end-of-day liquidity point across the calendar."
          formula="MIN(Daily Closing Cash)"
        />
        <MetricCard
          label="First Shortfall Date"
          value={evaluation.dateOfFirstShortfall ?? 'Solvent'}
          tone={evaluation.dateOfFirstShortfall ? 'warning' : 'positive'}
          meaning="First date when cash falls below zero."
          formula="First t with Cash_t < 0"
        />
        <MetricCard
          label="Peak Funding Gap"
          value={formatMoney(evaluation.peakFundingGapMinor, cur)}
          tone={evaluation.peakFundingGapMinor > 0 ? 'negative' : 'positive'}
          meaning="Maximum overdraft or bridge capital needed to stay above zero."
          formula="MAX(0, −Min Cash)"
        />
        <MetricCard
          label="Additional Capital Req."
          value={formatMoney(evaluation.additionalCapitalRequiredMinor, cur)}
          sublabel={`Target reserve: ${formatMoney(evaluation.reserveTargetMinor, cur, { compact: true })}`}
          tone={evaluation.additionalCapitalRequiredMinor > 0 ? 'warning' : 'positive'}
          meaning="Capital needed to keep cash above the contingency reserve floor at all times."
          formula="MAX(0, Reserve Target − Min Cash)"
        />
        <MetricCard
          label="Reserve-Adj. Min Cash"
          value={formatMoney(evaluation.reserveAdjustedMinCashMinor, cur)}
          tone={evaluation.reserveAdjustedMinCashMinor < 0 ? 'warning' : 'positive'}
          meaning="Minimum cash balance after deducting dedicated contingency reserve requirements."
          formula="Min Cash − Contingency Target"
        />
      </div>

      {/* Period View Switcher + Chart */}
      <ChartCard
        title="Date-Aware Cash-Flow Waterfall & Closing Balance Curve"
        questionAnswered="How do receipts and disbursements cluster by week, month, or race weekend, and where does cash drop below zero?"
        rightSlot={
          <div className="inline-flex rounded-[2px] border border-line bg-ink p-0.5 text-xs">
            {(
              [
                { id: 'weekly', label: 'Weekly' },
                { id: 'monthly', label: 'Monthly' },
                { id: 'event', label: 'Race-by-Race' }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGranularity(opt.id)}
                className={`rounded-[2px] px-2.5 py-1 font-medium transition-colors ${
                  granularity === opt.id
                    ? 'bg-paper text-ink font-semibold'
                    : 'text-mist hover:text-paper'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        }
      >
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 6, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="label"
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                stroke="#334155"
                interval={granularity === 'weekly' ? 3 : 0}
              />
              <YAxis
                width={76}
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                stroke="#334155"
                tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                formatter={(v: number, name: string) => [formatMoney(toMinor(v), cur), name]}
              />
              <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" strokeWidth={1.5} />
              <ReferenceLine
                y={toMajor(evaluation.reserveTargetMinor)}
                stroke="#f59e0b"
                strokeDasharray="3 3"
              />
              <Bar dataKey="receipts" name="Cash Receipts" fill="#10b981" fillOpacity={0.65} isAnimationActive={false} />
              <Bar dataKey="payments" name="Cash Payments" fill="#f43f5e" fillOpacity={0.55} isAnimationActive={false} />
              <Line
                type="monotone"
                dataKey="closing"
                name="Closing Cash"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      {/* Period Summary Table */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <h3 className="mb-3 font-display text-sm font-semibold text-slate-100">
          {granularity === 'weekly'
            ? 'Weekly'
            : granularity === 'monthly'
            ? 'Monthly'
            : 'Race-by-Race'}{' '}
          Cash-Flow Schedule
        </h3>
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-ink-2 border-b border-line text-[10px] uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Period</th>
                <th className="py-2 pr-2 text-right">Opening Cash</th>
                <th className="py-2 pr-2 text-right">Receipts</th>
                <th className="py-2 pr-2 text-right">Payments</th>
                <th className="py-2 pr-2 text-right">Net Movement</th>
                <th className="py-2 pr-2 text-right">Closing Cash</th>
                <th className="py-2 text-right">Reserve-Adj. Liquidity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono-num">
              {periods.map((p) => (
                <tr key={p.periodKey} className="hover:bg-slate-800/30">
                  <td className="py-1.5 pr-2 font-sans text-slate-200">{p.label}</td>
                  <td className="py-1.5 pr-2 text-right text-slate-400">
                    {formatMoney(p.openingCashMinor, cur)}
                  </td>
                  <td className="py-1.5 pr-2 text-right text-emerald-400">
                    {p.receiptsMinor > 0 ? `+${formatMoney(p.receiptsMinor, cur)}` : '—'}
                  </td>
                  <td className="py-1.5 pr-2 text-right text-rose-300">
                    {p.paymentsMinor > 0 ? `-${formatMoney(p.paymentsMinor, cur)}` : '—'}
                  </td>
                  <td
                    className={`py-1.5 pr-2 text-right ${
                      p.netMovementMinor >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {formatMoney(p.netMovementMinor, cur, { showSign: true })}
                  </td>
                  <td
                    className={`py-1.5 pr-2 text-right font-semibold ${
                      p.closingCashMinor < 0 ? 'text-rose-400' : 'text-slate-100'
                    }`}
                  >
                    {formatMoney(p.closingCashMinor, cur)}
                  </td>
                  <td
                    className={`py-1.5 text-right ${
                      p.reserveAdjustedClosingMinor < 0 ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {formatMoney(p.reserveAdjustedClosingMinor, cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Full Transaction Ledger */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Chronological Cash Ledger ({filteredLedger.length} entries)
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Filter transactions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded border border-slate-700 bg-ink px-2.5 py-1 text-xs text-slate-100"
            />
            <select
              value={txFilter}
              onChange={(e) => setTxFilter(e.target.value as 'all' | 'inflow' | 'outflow')}
              className="rounded border border-slate-700 bg-ink px-2 py-1 text-xs text-slate-200"
            >
              <option value="all">All Transactions</option>
              <option value="inflow">Receipts Only</option>
              <option value="outflow">Payments Only</option>
            </select>
          </div>
        </div>
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-ink-2 border-b border-line text-[10px] uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Date</th>
                <th className="py-2 pr-2">Description</th>
                <th className="py-2 pr-2">Type / Tier</th>
                <th className="py-2 pr-2 text-right">Cash Flow</th>
                <th className="py-2 text-right">Running Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredLedger.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-800/30">
                  <td className="py-1.5 pr-2 font-mono-num text-[11px] text-slate-400">{tx.date}</td>
                  <td className="py-1.5 pr-2 text-slate-200">{tx.title}</td>
                  <td className="py-1.5 pr-2 text-[11px] text-slate-400">
                    {tx.direction === 'inflow'
                      ? `${tx.certaintyTier ?? 'funding'}`
                      : `${tx.accountingClass.toUpperCase()} • ${tx.categoryOrSourceType}`}
                  </td>
                  <td
                    className={`py-1.5 pr-2 text-right font-mono-num ${
                      tx.direction === 'inflow' ? 'text-emerald-400' : 'text-rose-300'
                    }`}
                  >
                    {tx.direction === 'inflow' ? '+' : '-'}
                    {formatMoney(tx.amountMinor, cur)}
                  </td>
                  <td
                    className={`py-1.5 text-right font-mono-num font-semibold ${
                      tx.runningBalanceMinor < 0 ? 'text-rose-400' : 'text-slate-100'
                    }`}
                  >
                    {formatMoney(tx.runningBalanceMinor, cur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
