import React, { useEffect, useState } from 'react';
import { PlusCircle, Trash2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import type {
  CurrencyCode,
  FinancialEvaluation,
  FundingSource,
  FundingSourceType,
  PaymentStatus,
  SeasonPlan
} from '../engine/types';
import { FUNDING_TYPE_LABELS, formatMoney, toMajor, toMinor } from '../engine/money';
import { SliderControl } from '../components/SliderControl';
import { ChartCard } from '../components/ChartCard';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

const FUNDING_TYPES = Object.keys(FUNDING_TYPE_LABELS) as FundingSourceType[];

export interface RevenueIntelligenceProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
  onUpdatePlan: (updater: (prev: SeasonPlan) => SeasonPlan) => void;
}

export const RevenueIntelligence: React.FC<RevenueIntelligenceProps> = ({
  plan,
  evaluation,
  onUpdatePlan
}) => {
  const cur = plan.baseCurrency;
  const [name, setName] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [type, setType] = useState<FundingSourceType>('sponsorship');
  const [currency, setCurrency] = useState<CurrencyCode>(cur);
  const [contractedMajor, setContractedMajor] = useState('150000');
  const [receivedMajor, setReceivedMajor] = useState('0');
  const [expectedDate, setExpectedDate] = useState('2026-06-01');
  const [confidencePct, setConfidencePct] = useState(85);
  const [isCommitted, setIsCommitted] = useState(true);
  const [restrictions, setRestrictions] = useState('');

  useEffect(() => {
    setCurrency(cur);
  }, [plan.id, cur]);

  const handleAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(contractedMajor) || 0);
    const rec = Math.min(amt, Math.max(0, Number(receivedMajor) || 0));
    if (!name.trim()) return;

    const src: FundingSource = {
      id: `fund-usr-${Date.now()}`,
      name: name.trim(),
      counterparty: counterparty.trim() || 'Partner',
      type,
      currency,
      contractedAmountMinor: toMinor(amt),
      receivedAmountMinor: toMinor(rec),
      expectedDate,
      status: rec >= amt && amt > 0 ? 'received' : isCommitted ? 'contracted_pending' : 'pledged_uncontracted',
      confidencePct,
      isCommitted,
      restrictions: restrictions.trim() || undefined,
      provenance: 'user_entered'
    };

    onUpdatePlan((prev) => ({
      ...prev,
      fundingSources: [...prev.fundingSources, src]
    }));
    setName('');
    setCounterparty('');
    setRestrictions('');
  };

  const chartData = plan.fundingSources.map((s) => ({
    name: s.name.length > 22 ? `${s.name.slice(0, 20)}…` : s.name,
    Received: toMajor(s.receivedAmountMinor),
    Outstanding: toMajor(Math.max(0, s.contractedAmountMinor - s.receivedAmountMinor))
  }));

  return (
    <div className="space-y-5">
      {/* Funding Certainty Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-[2px] border border-emerald-500/30 bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Received Cash</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-emerald-400">
            {formatMoney(evaluation.funding.receivedMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-sky-500/30 bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Contracted Committed</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-sky-300">
            {formatMoney(evaluation.funding.contractedCommittedMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Expected (Risk-Weighted)</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-paper">
            {formatMoney(evaluation.funding.expectedRiskAdjustedMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-amber-500/30 bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Uncertain / Speculative</div>
          <div className="mt-1 font-mono-num text-lg font-semibold text-amber-300">
            {formatMoney(evaluation.funding.speculativeUncontractedMinor, cur)}
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Top Sponsor Reliance &amp; HHI</div>
          <div className="mt-1 flex items-baseline justify-between gap-2 font-mono-num">
            <span className="text-lg font-semibold text-signal">
              {evaluation.funding.largestSponsorSharePct}%
            </span>
            <span
              className={`rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium ${
                (evaluation.funding.hhiConcentration ?? 0) >= 2500
                  ? 'border border-amber-500/40 bg-amber-500/10 text-amber-300'
                  : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              }`}
              title="Rhoades (1993) Herfindahl-Hirschman Index (0–10,000); >= 2,500 signals high funding concentration"
            >
              HHI {Math.round(evaluation.funding.hhiConcentration ?? 0).toLocaleString('en-US')}
            </span>
          </div>
        </div>
      </div>

      {/* Add Funding Agreement */}
      <form
        onSubmit={handleAddSource}
        className="rounded-[2px] border border-line bg-ink-2 p-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <PlusCircle className="h-4 w-4 text-signal" />
          <h3 className="font-display text-sm font-semibold text-paper">
            Add Sponsorship or Commercial Funding Agreement
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="fund-new-name" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Funding Agreement Name
            </label>
            <input
              id="fund-new-name"
              type="text"
              placeholder="Funding agreement name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="fund-new-type" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Source Category
            </label>
            <select
              id="fund-new-type"
              value={type}
              onChange={(e) => setType(e.target.value as FundingSourceType)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            >
              {FUNDING_TYPES.map((t) => (
                <option key={t} value={t}>
                  {FUNDING_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="fund-new-contracted" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Contracted / Target Amount
            </label>
            <div className="flex gap-1">
              <select
                aria-label="Funding currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="min-h-11 sm:min-h-0 w-20 rounded-[2px] border border-line bg-ink px-1.5 py-1.5 text-xs text-paper"
              >
                <option value="INR">INR</option>
                <option value="GBP">GBP</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
              </select>
              <input
                id="fund-new-contracted"
                type="number"
                min="0"
                placeholder="Contracted"
                value={contractedMajor}
                onChange={(e) => setContractedMajor(e.target.value)}
                className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 font-mono-num text-xs text-paper"
              />
            </div>
          </div>
          <div>
            <label htmlFor="fund-new-received" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Received To Date
            </label>
            <input
              id="fund-new-received"
              type="number"
              min="0"
              placeholder="Received"
              value={receivedMajor}
              onChange={(e) => setReceivedMajor(e.target.value)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 font-mono-num text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="fund-new-date" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Expected Settlement Date
            </label>
            <input
              id="fund-new-date"
              type="date"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            />
          </div>
          <div className="flex items-end">
            <label className="flex min-h-11 sm:min-h-0 w-full items-center gap-2 rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper">
              <input
                type="checkbox"
                checked={isCommitted}
                onChange={(e) => setIsCommitted(e.target.checked)}
                className="accent-signal"
              />
              Legally Contracted ({confidencePct}%)
            </label>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] bg-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-2"
            >
              + Add Source
            </button>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="fund-new-counterparty" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Counterparty / Sponsor Entity
            </label>
            <input
              id="fund-new-counterparty"
              type="text"
              placeholder="Counterparty / Sponsor entity"
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="fund-new-restrictions" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Contract Restrictions / Activation Terms
            </label>
            <input
              id="fund-new-restrictions"
              type="text"
              placeholder="Optional restrictions or activation terms"
              value={restrictions}
              onChange={(e) => setRestrictions(e.target.value)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
            />
          </div>
        </div>
        <div className="mt-3 max-w-xs">
          <SliderControl
            id="new-source-conf"
            label="Collection Confidence %"
            min={0}
            max={100}
            step={5}
            value={confidencePct}
            formatValue={(v) => `${v}%`}
            onChange={setConfidencePct}
          />
        </div>
      </form>

      {/* Funding Agreements & Multi-Tranche Schedules */}
      <div className="space-y-3">
        {plan.fundingSources.map((src) => {
          const outstanding = Math.max(0, src.contractedAmountMinor - src.receivedAmountMinor);
          return (
            <section
              key={src.id}
              className="rounded-[2px] border border-line bg-ink-2 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display text-sm font-semibold text-slate-100">
                      {src.name}
                    </h4>
                    <ProvenanceBadge tag={src.provenance} compact />
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                        src.isCommitted
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {src.isCommitted ? 'Contracted' : 'Uncontracted / Speculative'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {FUNDING_TYPE_LABELS[src.type]} • {src.counterparty}
                    {src.restrictions && (
                      <span className="ml-2 text-amber-300/90">• Restriction: {src.restrictions}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Payment status for ${src.name}`}
                    value={src.status}
                    onChange={(e) => {
                      const nextStatus = e.target.value as PaymentStatus;
                      onUpdatePlan((prev) => ({
                        ...prev,
                        fundingSources: prev.fundingSources.map((f) =>
                          f.id === src.id
                            ? {
                                ...f,
                                status: nextStatus,
                                tranches: f.tranches?.map((tr) =>
                                  tr.status === 'received' && nextStatus !== 'defaulted'
                                    ? tr
                                    : { ...tr, status: nextStatus }
                                ),
                                provenance: 'user_entered'
                              }
                            : f
                        )
                      }));
                    }}
                    className="rounded border border-slate-700 bg-ink px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="received">Received</option>
                    <option value="contracted_pending">Contracted Pending</option>
                    <option value="invoiced">Invoiced</option>
                    <option value="pledged_uncontracted">Pledged (Uncontracted)</option>
                    <option value="delayed">Delayed</option>
                    <option value="defaulted">Defaulted</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePlan((prev) => ({
                        ...prev,
                        fundingSources: prev.fundingSources.filter((f) => f.id !== src.id)
                      }))
                    }
                    className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                    title="Delete funding source"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded border border-line bg-ink p-2.5">
                  <div className="text-[10px] uppercase text-slate-500">Contracted / Target</div>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-slate-100">
                    {formatMoney(src.contractedAmountMinor, src.currency)}
                  </div>
                </div>
                <div className="rounded border border-line bg-ink p-2.5">
                  <div className="text-[10px] uppercase text-slate-500">Received</div>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-emerald-400">
                    {formatMoney(src.receivedAmountMinor, src.currency)}
                  </div>
                </div>
                <div className="rounded border border-line bg-ink p-2.5">
                  <div className="text-[10px] uppercase text-slate-500">Outstanding</div>
                  <div className="mt-0.5 font-mono-num text-sm font-semibold text-amber-300">
                    {formatMoney(outstanding, src.currency)}
                  </div>
                </div>
                <div>
                  <SliderControl
                    id={`conf-${src.id}`}
                    label="Confidence %"
                    min={0}
                    max={100}
                    step={5}
                    value={src.confidencePct}
                    formatValue={(v) => `${v}%`}
                    onChange={(v) =>
                      onUpdatePlan((prev) => ({
                        ...prev,
                        fundingSources: prev.fundingSources.map((f) =>
                          f.id === src.id
                            ? {
                                ...f,
                                confidencePct: v,
                                tranches: f.tranches?.map((tr) =>
                                  tr.status === 'received' ? tr : { ...tr, confidencePct: v }
                                )
                              }
                            : f
                        )
                      }))
                    }
                  />
                </div>
              </div>

              {/* Tranche Breakdown if Multi-Tranche */}
              {src.tranches && src.tranches.length > 0 && (
                <div className="mt-3 overflow-x-auto rounded border border-line bg-ink p-2.5">
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Instalment Tranches (Editable Due Dates)
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-line text-[10px] text-slate-500">
                      <tr>
                        <th className="py-1">Tranche</th>
                        <th className="py-1">Due Date</th>
                        <th className="py-1">Status</th>
                        <th className="py-1 text-right">Amount</th>
                        <th className="py-1 text-right">Received</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {src.tranches.map((tr) => (
                        <tr key={tr.id}>
                          <td className="py-1.5 text-slate-200">{tr.label}</td>
                          <td className="py-1.5">
                            <input
                              type="date"
                              value={tr.dueDate}
                              onChange={(e) =>
                                onUpdatePlan((prev) => ({
                                  ...prev,
                                  fundingSources: prev.fundingSources.map((f) =>
                                    f.id === src.id
                                      ? {
                                          ...f,
                                          tranches: f.tranches?.map((t) =>
                                            t.id === tr.id ? { ...t, dueDate: e.target.value } : t
                                          )
                                        }
                                      : f
                                  )
                                }))
                              }
                              className="rounded border border-slate-700 bg-ink-2 px-1.5 py-0.5 font-mono-num text-[11px] text-slate-200"
                            />
                          </td>
                          <td className="py-1.5 text-[11px] text-slate-400">{tr.status.replace('_', ' ')}</td>
                          <td className="py-1.5 text-right font-mono-num text-slate-100">
                            {formatMoney(tr.amountMinor, src.currency)}
                          </td>
                          <td className="py-1.5 text-right font-mono-num text-emerald-400">
                            {formatMoney(tr.receivedMinor, src.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          );
        })}
      </div>

      <ChartCard
        title="Funding Sources: Received vs. Outstanding Receivables"
        questionAnswered="Which partners still owe scheduled tranches and represent collection timing risk?"
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height={256}>
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 6, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} stroke="#334155" />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                stroke="#334155"
                tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                formatter={(v: number, name: string) => [formatMoney(toMinor(v), cur), name]}
              />
              <Bar dataKey="Received" stackId="s" fill="#10b981" isAnimationActive={false} />
              <Bar dataKey="Outstanding" stackId="s" fill="#f59e0b" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
};
