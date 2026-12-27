import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CalendarPlus, Ban, Trash2, CheckSquare, Square } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import type { CalendarEvent, EventType, FinancialEvaluation, SeasonPlan, TravelTier } from '../engine/types';
import { evaluateSeasonPlan } from '../engine/ledger';
import { formatMoney, toMajor, toMinor } from '../engine/money';
import { addDaysIso, daysBetweenIso } from '../engine/cashflow';
import { ALL_SAMPLE_TEMPLATES } from '../data/templates';
import { ChartCard } from '../components/ChartCard';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { EmptyState } from '../components/EmptyState';

export interface CalendarPlannerProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
  onUpdatePlan: (updater: (prev: SeasonPlan) => SeasonPlan) => void;
  onLoadTemplate: (templateId: string) => void;
}

export const CalendarPlanner: React.FC<CalendarPlannerProps> = ({
  plan,
  evaluation,
  onUpdatePlan,
  onLoadTemplate
}) => {
  const cur = plan.baseCurrency;
  const [newName, setNewName] = useState('');
  const [newCircuit, setNewCircuit] = useState('');
  const [newCountry, setNewCountry] = useState('India');
  const [newType, setNewType] = useState<EventType>('race_weekend');
  const [newStart, setNewStart] = useState('2026-07-10');
  const [newEnd, setNewEnd] = useState('2026-07-12');
  const [newTier, setNewTier] = useState<TravelTier>('domestic');
  const [compareBaselineId, setCompareBaselineId] = useState<string>(ALL_SAMPLE_TEMPLATES[0].id);

  const baselineEval = useMemo(() => {
    const baseTemplate =
      ALL_SAMPLE_TEMPLATES.find((t) => t.id === compareBaselineId) ?? ALL_SAMPLE_TEMPLATES[0];
    return { template: baseTemplate, evalResult: evaluateSeasonPlan(baseTemplate) };
  }, [compareBaselineId]);

  const sortedEvents = [...plan.events].sort((a, b) => a.roundNumber - b.roundNumber);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCircuit.trim()) return;
    const nextRound =
      newType === 'race_weekend'
        ? Math.max(0, ...plan.events.map((ev) => ev.roundNumber)) + 1
        : 0;
    const evt: CalendarEvent = {
      id: `evt-custom-${Date.now()}`,
      roundNumber: nextRound,
      name: newName.trim(),
      circuit: newCircuit.trim(),
      country: newCountry.trim() || 'TBD',
      eventType: newType,
      startDate: newStart,
      endDate: newEnd >= newStart ? newEnd : newStart,
      included: true,
      cancelled: false,
      travelTier: newTier,
      distanceKm: newTier === 'flyaway' ? 4500 : newTier === 'continental' ? 950 : 400,
      crewCount: 5,
      nights: 3,
      provenance: 'user_entered'
    };
    onUpdatePlan((prev) => ({ ...prev, events: [...prev.events, evt] }));
    setNewName('');
    setNewCircuit('');
  };

  const moveEvent = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= sortedEvents.length) return;
    const copy = [...sortedEvents];
    const [removed] = copy.splice(index, 1);
    copy.splice(target, 0, removed);
    let raceSeq = 0;
    const renumbered = copy.map((ev) => {
      if (ev.eventType === 'race_weekend') {
        raceSeq += 1;
        return { ...ev, roundNumber: raceSeq };
      }
      return { ...ev, roundNumber: 0 };
    });
    onUpdatePlan((prev) => ({ ...prev, events: renumbered }));
  };

  const eventChartData = evaluation.eventCostSummary.map((item) => ({
    name: item.name.replace(/^Round \d+\s*[—-]\s*/, 'R'),
    costMajor: toMajor(item.costMinor),
    status: item.cancelled ? 'Cancelled (Non-Ref)' : item.included ? 'Active' : 'Skipped'
  }));

  return (
    <div className="space-y-5">
      {/* Sample Championship Templates */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-paper">
              Championship Setup &amp; Benchmark Templates
            </h2>
            <p className="text-xs text-mist">
              Switch between our INR illustrative case study and sourced F4, GT4, GT3, and UK Club templates, or customize below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_SAMPLE_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onLoadTemplate(t.id)}
                className={`rounded-[2px] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  plan.id === t.id
                    ? 'border-paper bg-paper text-ink font-semibold'
                    : 'border-line bg-ink text-paper/80 hover:border-paper/40'
                }`}
              >
                {t.name.split('(')[0].trim()} ({t.baseCurrency})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="champ-name-input" className="text-[11px] uppercase tracking-wider text-mist">
              Championship Name
            </label>
            <input
              id="champ-name-input"
              type="text"
              value={plan.championshipName}
              onChange={(e) =>
                onUpdatePlan((prev) => ({
                  ...prev,
                  championshipName: e.target.value,
                  templateBadge: 'CUSTOM USER PLAN'
                }))
              }
              className="mt-1 min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper focus:border-paper focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="champ-tier-input" className="text-[11px] uppercase tracking-wider text-mist">
              Category / Class Tier
            </label>
            <input
              id="champ-tier-input"
              type="text"
              value={plan.categoryTier}
              onChange={(e) =>
                onUpdatePlan((prev) => ({ ...prev, categoryTier: e.target.value }))
              }
              className="mt-1 min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper focus:border-paper focus:outline-none"
            />
          </div>
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-mist">
              Active Rounds / Tests
            </span>
            <div className="mt-1 flex min-h-11 sm:min-h-0 items-center gap-3 rounded-[2px] border border-line bg-ink px-3 py-1.5 font-mono-num text-xs text-paper">
              <span>
                {plan.events.filter((e) => e.included && !e.cancelled && e.eventType === 'race_weekend').length} Races
              </span>
              <span className="text-mist">•</span>
              <span>
                {plan.events.filter((e) => e.included && !e.cancelled && e.eventType !== 'race_weekend').length} Tests
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Add Race / Test Session Form */}
      <form
        onSubmit={handleAddEvent}
        className="rounded-[2px] border border-line bg-ink-2 p-4"
      >
        <div className="mb-3 flex items-center gap-2">
          <CalendarPlus className="h-4 w-4 text-signal" />
          <h3 className="font-display text-sm font-semibold text-paper">
            Add Race Weekend or Testing Session
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="evt-new-name" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Event Name
            </label>
            <input
              id="evt-new-name"
              type="text"
              placeholder="e.g. Round 7 — Goa"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="evt-new-circuit" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Circuit
            </label>
            <input
              id="evt-new-circuit"
              type="text"
              placeholder="Circuit name"
              value={newCircuit}
              onChange={(e) => setNewCircuit(e.target.value)}
              required
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="evt-new-country" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Country / City
            </label>
            <input
              id="evt-new-country"
              type="text"
              placeholder="Country / City"
              value={newCountry}
              onChange={(e) => setNewCountry(e.target.value)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2.5 py-1.5 text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="evt-new-type" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Session Type
            </label>
            <select
              id="evt-new-type"
              value={newType}
              onChange={(e) => setNewType(e.target.value as EventType)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            >
              <option value="race_weekend">Race Weekend</option>
              <option value="official_test">Official Test</option>
              <option value="private_test">Private Test</option>
            </select>
          </div>
          <div>
            <label htmlFor="evt-new-start" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Start Date
            </label>
            <input
              id="evt-new-start"
              type="date"
              value={newStart}
              onChange={(e) => {
                setNewStart(e.target.value);
                if (e.target.value > newEnd) setNewEnd(e.target.value);
              }}
              aria-label="Event start date"
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            />
          </div>
          <div>
            <label htmlFor="evt-new-tier" className="block text-[10px] uppercase tracking-wider text-mist mb-1">
              Travel Tier
            </label>
            <select
              id="evt-new-tier"
              value={newTier}
              onChange={(e) => setNewTier(e.target.value as TravelTier)}
              className="min-h-11 sm:min-h-0 w-full rounded-[2px] border border-line bg-ink px-2 py-1.5 text-xs text-paper"
            >
              <option value="local">Local</option>
              <option value="domestic">Domestic</option>
              <option value="continental">Continental</option>
              <option value="flyaway">Flyaway</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              className="min-h-11 sm:min-h-0 w-full sm:w-auto rounded-[2px] bg-paper px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-2"
            >
              + Add Event
            </button>
          </div>
        </div>
      </form>

      {/* Calendar Events Table */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Season Calendar &amp; Event-Specific Cost Schedule
          </h3>
          <span className="text-xs text-slate-400">
            Skipping removes event costs; Cancelling retains non-refundable deposits
          </span>
        </div>

        {sortedEvents.length === 0 ? (
          <EmptyState
            title="No Events on Calendar"
            description="Add a race weekend or testing session above, or load a championship template."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2 pr-2">Order</th>
                  <th className="py-2 pr-2">Event</th>
                  <th className="py-2 pr-2">Type</th>
                  <th className="py-2 pr-2">Start Date</th>
                  <th className="py-2 pr-2">Travel</th>
                  <th className="py-2 pr-2 text-right">Event Cost</th>
                  <th className="py-2 pr-2 text-center">Included</th>
                  <th className="py-2 pr-2 text-center">Cancelled</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {sortedEvents.map((evt, idx) => {
                  const evtSummary = evaluation.eventCostSummary.find((s) => s.eventId === evt.id);
                  return (
                    <tr
                      key={evt.id}
                      className={`${!evt.included ? 'opacity-45' : ''} hover:bg-slate-800/30`}
                    >
                      <td className="py-2 pr-2 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveEvent(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                            title="Move earlier"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveEvent(idx, 1)}
                            disabled={idx === sortedEvents.length - 1}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-30"
                            title="Move later"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-2 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-100">{evt.name}</span>
                          <ProvenanceBadge tag={evt.provenance} compact />
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {evt.circuit} • {evt.country}
                        </div>
                      </td>
                      <td className="py-2 pr-2 text-[11px] text-slate-300">
                        {evt.eventType.replace('_', ' ')}
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          type="date"
                          aria-label={`Start date for ${evt.name}`}
                          value={evt.startDate}
                          onChange={(e) => {
                            const nextStart = e.target.value;
                            const spanDays = Math.max(0, daysBetweenIso(evt.startDate, evt.endDate));
                            onUpdatePlan((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === evt.id
                                  ? {
                                      ...item,
                                      startDate: nextStart,
                                      endDate: addDaysIso(nextStart, spanDays)
                                    }
                                  : item
                              )
                            }));
                          }}
                          className="rounded border border-slate-700 bg-ink px-1.5 py-0.5 font-mono-num text-[11px] text-slate-200"
                        />
                      </td>
                      <td className="py-2 pr-2 capitalize text-slate-300">{evt.travelTier}</td>
                      <td className="py-2 pr-2 text-right font-mono-num text-slate-100">
                        {formatMoney(evtSummary?.costMinor ?? 0, cur)}
                      </td>
                      <td className="py-2 pr-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePlan((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === evt.id ? { ...item, included: !item.included } : item
                              )
                            }))
                          }
                          title="Include or skip round"
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] ${
                            evt.included
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {evt.included ? (
                            <CheckSquare className="h-3.5 w-3.5" />
                          ) : (
                            <Square className="h-3.5 w-3.5" />
                          )}
                          {evt.included ? 'Active' : 'Skipped'}
                        </button>
                      </td>
                      <td className="py-2 pr-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePlan((prev) => ({
                              ...prev,
                              events: prev.events.map((item) =>
                                item.id === evt.id ? { ...item, cancelled: !item.cancelled } : item
                              )
                            }))
                          }
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] ${
                            evt.cancelled
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <Ban className="h-3 w-3" />
                          {evt.cancelled ? 'Cancelled' : 'Live'}
                        </button>
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePlan((prev) => ({
                              ...prev,
                              events: prev.events.filter((item) => item.id !== evt.id)
                            }))
                          }
                          aria-label={`Remove ${evt.name}`}
                          className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Event Cost Comparison & Calendar A vs B Delta */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard
          title="Per-Event Financial Footprint"
          questionAnswered="Which race weekends or tests drive the steepest cash outflows?"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height={256}>
              <BarChart data={eventChartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} stroke="#334155" />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  stroke="#334155"
                  tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                  formatter={(v: number) => [formatMoney(toMinor(v), cur), 'Event Cost']}
                />
                <Bar dataKey="costMajor" fill="#38bdf8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <section className="rounded-[2px] border border-line bg-ink-2 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-100">
                Calendar Financial Comparison (Active vs. Benchmark)
              </h3>
              <p className="text-xs text-slate-400">
                Evaluate how skipping/adding events changes budget and peak cash shortfall.
              </p>
            </div>
            <select
              value={compareBaselineId}
              onChange={(e) => setCompareBaselineId(e.target.value)}
              className="rounded border border-slate-700 bg-ink px-2 py-1 text-xs text-slate-200"
            >
              {ALL_SAMPLE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  vs. {t.name.split('(')[0].trim()} ({t.baseCurrency})
                </option>
              ))}
            </select>
          </div>

          <table className="w-full text-xs">
            <thead className="border-b border-line text-[10px] uppercase text-slate-500">
              <tr>
                <th className="py-2 text-left">Metric</th>
                <th className="py-2 text-right">Active Plan ({cur})</th>
                <th className="py-2 text-right">Benchmark ({baselineEval.template.baseCurrency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono-num">
              <tr>
                <td className="py-2 font-sans text-slate-300">Included Race Weekends</td>
                <td className="py-2 text-right text-slate-100">
                  {plan.events.filter((e) => e.included && !e.cancelled && e.eventType === 'race_weekend').length}
                </td>
                <td className="py-2 text-right text-slate-400">
                  {baselineEval.template.events.filter((e) => e.included && !e.cancelled && e.eventType === 'race_weekend').length}
                </td>
              </tr>
              <tr>
                <td className="py-2 font-sans text-slate-300">Total Season Budget</td>
                <td className="py-2 text-right text-slate-100">
                  {formatMoney(evaluation.totalSeasonBudgetMinor, cur)}
                </td>
                <td className="py-2 text-right text-slate-400">
                  {formatMoney(baselineEval.evalResult.totalSeasonBudgetMinor, baselineEval.template.baseCurrency)}
                </td>
              </tr>
              <tr>
                <td className="py-2 font-sans text-slate-300">Operating Profit</td>
                <td className="py-2 text-right text-emerald-300">
                  {formatMoney(evaluation.operatingProfitMinor, cur, { showSign: true })}
                </td>
                <td className="py-2 text-right text-slate-400">
                  {formatMoney(baselineEval.evalResult.operatingProfitMinor, baselineEval.template.baseCurrency, { showSign: true })}
                </td>
              </tr>
              <tr>
                <td className="py-2 font-sans text-slate-300">Minimum Cash Trough</td>
                <td className={`py-2 text-right ${evaluation.minimumCashBalanceMinor < 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
                  {formatMoney(evaluation.minimumCashBalanceMinor, cur)}
                </td>
                <td className="py-2 text-right text-slate-400">
                  {formatMoney(baselineEval.evalResult.minimumCashBalanceMinor, baselineEval.template.baseCurrency)}
                </td>
              </tr>
              <tr>
                <td className="py-2 font-sans text-slate-300">Peak Funding Shortfall</td>
                <td className="py-2 text-right text-amber-300">
                  {formatMoney(evaluation.peakFundingGapMinor, cur)}
                </td>
                <td className="py-2 text-right text-slate-400">
                  {formatMoney(baselineEval.evalResult.peakFundingGapMinor, baselineEval.template.baseCurrency)}
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};
