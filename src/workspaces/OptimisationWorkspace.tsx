import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Lock, Unlock, SlidersHorizontal, ArrowRight } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import type { SeasonPlan } from '../engine/types';
import { formatMoney, toMajor, toMinor } from '../engine/money';
import {
  applyRobustOptimizationToPlan,
  buildDefaultOptimizerParams,
  extractEventCostProfiles,
  optimizeCalendarRobustMilp
} from '../engine/optimizer';
import { MetricCard } from '../components/MetricCard';
import { SliderControl } from '../components/SliderControl';
import { ChartCard } from '../components/ChartCard';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

export interface OptimisationWorkspaceProps {
  plan: SeasonPlan;
  onApplyPlan: (nextPlan: SeasonPlan) => void;
}

export const OptimisationWorkspace: React.FC<OptimisationWorkspaceProps> = ({
  plan,
  onApplyPlan
}) => {
  const cur = plan.baseCurrency;
  const activeProfiles = useMemo(() => extractEventCostProfiles(plan, 20), [plan]);
  const fullNominalMinor = useMemo(
    () => activeProfiles.reduce((s, p) => s + p.nominalCostMinor, 0),
    [activeProfiles]
  );
  const testEventCount = useMemo(
    () => activeProfiles.filter((p) => p.isTest).length,
    [activeProfiles]
  );

  const defaults = useMemo(() => buildDefaultOptimizerParams(plan), [plan]);

  const [gamma, setGamma] = useState<number>(defaults.gamma);
  const [shockBandPct, setShockBandPct] = useState<number>(defaults.shockBandPct);
  const [budgetRatioPct, setBudgetRatioPct] = useState<number>(92);
  const [minTestsRequired, setMinTestsRequired] = useState<number>(defaults.minTestsRequired);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);

  useEffect(() => {
    setGamma(defaults.gamma);
    setShockBandPct(defaults.shockBandPct);
    setBudgetRatioPct(92);
    setMinTestsRequired(defaults.minTestsRequired);
    setAppliedBanner(null);
  }, [plan.id, plan.baseCurrency, defaults.gamma, defaults.shockBandPct, defaults.minTestsRequired]);

  const availableEventBudgetMinor = Math.max(
    0,
    Math.round((fullNominalMinor * budgetRatioPct) / 100)
  );

  const result = useMemo(
    () =>
      optimizeCalendarRobustMilp(plan, {
        availableEventBudgetMinor,
        gamma,
        shockBandPct,
        minTestsRequired
      }),
    [plan, availableEventBudgetMinor, gamma, shockBandPct, minTestsRequired]
  );

  const gammaFrontierData = useMemo(() => {
    const steps = Array.from({ length: Math.min(8, Math.max(3, activeProfiles.length + 1)) }, (_, idx) => {
      const g = idx;
      const opt = optimizeCalendarRobustMilp(plan, {
        availableEventBudgetMinor,
        gamma: g,
        shockBandPct,
        minTestsRequired
      });
      return {
        gammaLabel: `Γ=${g}`,
        Nominal: toMajor(opt.totalNominalCostMinor),
        RobustWorstCase: toMajor(opt.robustWorstCaseCostMinor),
        SelectedEvents: opt.selectedCount
      };
    });
    return steps;
  }, [plan, activeProfiles.length, availableEventBudgetMinor, shockBandPct, minTestsRequired]);

  const eventChartData = result.allocations.map((a) => ({
    name: a.eventName.length > 18 ? `${a.eventName.slice(0, 16)}…` : a.eventName,
    Nominal: a.selected ? toMajor(a.nominalCostMinor) : 0,
    ShockBuffer: a.selected ? toMajor(a.worstCaseShockMinor) : 0,
    Pruned: !a.selected ? toMajor(a.nominalCostMinor) : 0
  }));

  const handleApplyOptimal = () => {
    if (result.status !== 'optimal') return;
    const nextPlan = applyRobustOptimizationToPlan(plan, result);
    onApplyPlan(nextPlan);
    setAppliedBanner(
      `Applied optimal calendar: ${result.selectedCount} selected, ${result.droppedEventIds.length} pruned (${formatMoney(result.robustWorstCaseCostMinor, cur)} worst-case protected).`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-signal">
                Bertsimas &amp; Sim (2004) MILP · Exact Branch-and-Bound
              </span>
              <ProvenanceBadge tag="calculated" />
            </div>
            <h2 className="font-display text-lg font-semibold text-paper">
              Robust Calendar &amp; Testing Optimiser under Cost Shock Uncertainty (Γ)
            </h2>
            <p className="text-xs leading-relaxed text-mist">
              Maximises total championship value across active events while guaranteeing that total
              nominal event expenses plus any{' '}
              <span className="font-mono text-paper">Γ = {gamma.toFixed(1)}</span> simultaneous{' '}
              <span className="font-mono text-paper">+{shockBandPct}%</span> per-event cost shocks stay
              within your allocated event budget envelope. Mandatory opener/flagged rounds remain locked.
            </p>
          </div>
          <button
            type="button"
            disabled={result.status !== 'optimal'}
            onClick={handleApplyOptimal}
            className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-signal bg-signal px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-signal/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Apply Optimal Calendar</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {appliedBanner && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-[2px] border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{appliedBanner}</span>
          </div>
        )}
      </section>

      {/* Parameter Sliders */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-signal" />
            <h3 className="font-display text-sm font-semibold text-paper">
              Uncertainty Budget (Γ) &amp; Event Envelope Parameters
            </h3>
          </div>
          <span className="font-mono text-xs text-mist">
            Full Event Cost Baseline: {formatMoney(fullNominalMinor, cur)} ({activeProfiles.length} active events)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SliderControl
            id="opt-budget-ratio"
            label="Event Budget Envelope"
            min={40}
            max={125}
            step={2}
            value={budgetRatioPct}
            defaultValue={92}
            formatValue={(v) => `${v}% (${formatMoney(Math.round((fullNominalMinor * v) / 100), cur, { compact: true })})`}
            onChange={setBudgetRatioPct}
          />
          <SliderControl
            id="opt-gamma"
            label="Uncertainty Budget (Γ shocks)"
            min={0}
            max={Math.max(1, activeProfiles.length)}
            step={0.5}
            value={gamma}
            defaultValue={defaults.gamma}
            formatValue={(v) => `Γ = ${v.toFixed(1)} events`}
            onChange={setGamma}
          />
          <SliderControl
            id="opt-shock-band"
            label="Shock Band per Event (δ)"
            min={0}
            max={40}
            step={5}
            value={shockBandPct}
            defaultValue={defaults.shockBandPct}
            formatValue={(v) => `+${v}%`}
            onChange={setShockBandPct}
          />
          <SliderControl
            id="opt-min-tests"
            label="Min Required Test Sessions"
            min={0}
            max={Math.max(0, testEventCount)}
            step={1}
            value={minTestsRequired}
            defaultValue={defaults.minTestsRequired}
            formatValue={(v) => `${v} / ${testEventCount} tests`}
            onChange={setMinTestsRequired}
          />
        </div>
      </section>

      {/* Solver KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Solver Status & Proof"
          value={result.status === 'optimal' ? 'GLOBAL OPTIMUM' : 'INFEASIBLE'}
          sublabel={
            result.status === 'optimal'
              ? `${result.selectedCount} / ${result.allocations.length} events retained · ${result.droppedEventIds.length} pruned`
              : 'Increase budget envelope or reduce Γ / required tests'
          }
          tone={result.status === 'optimal' ? 'positive' : 'negative'}
          provenance="calculated"
          meaning="Exact branch-and-bound MILP guarantees no alternative event subset achieves higher Championship Utility under the Γ worst-case budget constraint."
          formula="max Σ(v_e·x_e) s.t. x_m=1, Σ(c_e·x_e) + Γ-shock <= B"
        />
        <MetricCard
          label="Nominal Selected Event Spend"
          value={formatMoney(result.totalNominalCostMinor, cur)}
          sublabel={`Budget ceiling: ${formatMoney(result.availableBudgetMinor, cur)}`}
          tone="default"
          provenance="calculated"
          meaning="Direct event-specific spending across retained events excluding season-fixed registrations and salaries."
          formula="Σ_{e: x_e=1} DirectCost(e)"
        />
        <MetricCard
          label={`Robust Worst-Case Cost (Γ=${gamma.toFixed(1)})`}
          value={formatMoney(result.robustWorstCaseCostMinor, cur)}
          sublabel={`Headroom after Γ shocks: ${formatMoney(result.robustBudgetBufferMinor, cur)}`}
          tone={result.robustBudgetBufferMinor >= 0 ? 'info' : 'negative'}
          provenance="calculated"
          meaning="Exact Bertsimas-Sim worst-case expenditure if the top Γ selected events simultaneously incur a +δ% cost shock."
          formula="Σ c_e·x_e + Σ_{top ⌊Γ⌋} d_e + frac(Γ)·d_{next}"
        />
        <MetricCard
          label="Championship Value Retained"
          value={`${result.objectiveValue} pts`}
          sublabel={
            result.droppedEventNames.length > 0
              ? `Pruned: ${result.droppedEventNames.join(', ')}`
              : 'All championship & test sessions retained'
          }
          tone="info"
          provenance="calculated"
          meaning="Sum of strategic Championship Utility values across retained rounds and test days."
          formula="Σ_{e: x_e=1} Utility(e)"
        />
      </div>

      {/* Charts: Price of Robustness Frontier + Per-Event Keep/Prune */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="The Price of Robustness: Optimal Spend vs. Γ"
          questionAnswered="How does protecting against more simultaneous event cost shocks (Γ) raise required event contingency?"
          footerNote={`Selected budget cap: ${formatMoney(availableEventBudgetMinor, cur)} · Shock band: +${shockBandPct}%`}
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height={256}>
              <BarChart data={gammaFrontierData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="gammaLabel" tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="#334155" />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  stroke="#334155"
                  tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                  formatter={(v: number) => formatMoney(toMinor(v), cur)}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Nominal" name="Nominal Event Spend" fill="#94a3b8" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                <Bar dataKey="RobustWorstCase" name="Worst-Case Protected (Γ)" fill="#ff3d1f" radius={[2, 2, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Event Keep vs. Prune Breakdown"
          questionAnswered="Which events are kept under robust budget protection and which non-mandatory sessions are deferred?"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height={256}>
              <BarChart data={eventChartData} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9 }} interval={0} angle={-15} textAnchor="end" height={48} stroke="#334155" />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  stroke="#334155"
                  tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                  formatter={(v: number) => formatMoney(toMinor(v), cur)}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Nominal" stackId="a" name="Retained Nominal" fill="#f3f2ee" isAnimationActive={false} />
                <Bar dataKey="ShockBuffer" stackId="a" name="Shock Reserve (+δ)" fill="#f59e0b" isAnimationActive={false} />
                <Bar dataKey="Pruned" stackId="a" name="Pruned Event Cost" fill="#475569" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Allocation Matrix Table */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-paper">
            MILP Event Selection &amp; Worst-Case Shock Matrix
          </h3>
          {result.status === 'infeasible' && (
            <span className="inline-flex items-center gap-1.5 text-xs text-rose-400">
              <AlertTriangle className="h-3.5 w-3.5" />
              Mandatory constraints exceed available budget — relax budget % or Γ.
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-[11px] uppercase text-mist">
              <tr>
                <th className="py-2 pr-3">Decision</th>
                <th className="py-2 pr-3">Event</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Constraint</th>
                <th className="py-2 pr-3 text-right">Utility</th>
                <th className="py-2 pr-3 text-right">Nominal Direct Cost</th>
                <th className="py-2 text-right">Worst-Case (+{shockBandPct}%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {result.allocations.map((row) => (
                <tr key={row.eventId} className={row.selected ? 'text-paper' : 'text-mist/70'}>
                  <td className="py-2 pr-3 font-mono text-[11px]">
                    {row.selected ? (
                      <span className="inline-flex items-center gap-1 rounded-[2px] border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                        KEEP
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-[2px] border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-rose-300">
                        PRUNE
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3 font-medium">{row.eventName}</td>
                  <td className="py-2 pr-3 font-mono text-[11px] uppercase text-mist">
                    {row.eventType.replace('_', ' ')}
                  </td>
                  <td className="py-2 pr-3">
                    {row.isMandatory ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                        <Lock className="h-3 w-3" /> Mandatory
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-mist">
                        <Unlock className="h-3 w-3" /> Tradeable
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-right font-mono-num">{row.utilityValue}</td>
                  <td className="py-2 pr-3 text-right font-mono-num">
                    {formatMoney(row.nominalCostMinor, cur)}
                  </td>
                  <td className="py-2 text-right font-mono-num text-amber-300">
                    {formatMoney(row.worstCaseCostMinor, cur)}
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
