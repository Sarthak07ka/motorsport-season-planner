import React, { useEffect, useMemo, useState } from 'react';
import { Check, GitCompareArrows, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import type {
  OperationalDecisionConfig,
  SeasonPlan
} from '../engine/types';
import { formatMoney, toMajor, toMinor } from '../engine/money';
import {
  buildDefaultDecisionConfig,
  previewOperationalDecision
} from '../engine/decisions';
import { SliderControl } from '../components/SliderControl';
import { ChartCard } from '../components/ChartCard';

export interface DecisionSimulatorProps {
  plan: SeasonPlan;
  initialDecisionOverride?: Partial<OperationalDecisionConfig> | null;
  onCommitDecision: (modifiedPlan: SeasonPlan) => void;
}

export const DecisionSimulator: React.FC<DecisionSimulatorProps> = ({
  plan,
  initialDecisionOverride,
  onCommitDecision
}) => {
  const cur = plan.baseCurrency;
  const [decision, setDecision] = useState<OperationalDecisionConfig>(() => ({
    ...buildDefaultDecisionConfig(plan),
    ...(initialDecisionOverride ?? {})
  }));
  const [committedBanner, setCommittedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (initialDecisionOverride) {
      setDecision({
        ...buildDefaultDecisionConfig(plan),
        ...initialDecisionOverride
      });
    }
  }, [initialDecisionOverride, plan.id]);

  const preview = useMemo(
    () => previewOperationalDecision(plan, decision),
    [plan, decision]
  );

  const chartSeries = useMemo(() => {
    const afterMap = new Map(
      preview.after.monthlyCashFlow.map((m) => [m.periodKey, m.closingCashMinor])
    );
    return preview.before.monthlyCashFlow.map((m) => ({
      label: m.label,
      Baseline: toMajor(m.closingCashMinor),
      Proposed: toMajor(afterMap.get(m.periodKey) ?? m.closingCashMinor)
    }));
  }, [preview]);

  const injMaxMajor = Math.max(
    100_000,
    Math.round(toMajor(preview.before.totalSeasonBudgetMinor) * 0.3)
  );

  const handleReset = () => {
    setDecision(buildDefaultDecisionConfig(plan));
    setCommittedBanner(null);
  };

  const handleCommit = () => {
    onCommitDecision({
      ...preview.modifiedPlan,
      updatedAt: new Date().toISOString()
    });
    setCommittedBanner('Operational decision committed to active scenario.');
    setDecision(buildDefaultDecisionConfig(preview.modifiedPlan));
  };

  const includedEvents = plan.events.filter((e) => e.included);

  return (
    <div className="space-y-5">
      {/* Header & Commit Actions */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-line bg-ink-2 p-4">
        <div>
          <div className="flex items-center gap-2">
            <GitCompareArrows className="h-4 w-4 text-signal" />
            <h2 className="font-display text-sm font-semibold text-paper">
              Pre-Commit Operational Decision Simulator
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-mist">
            Compose operational trade-offs and inspect cash-flow, profit, and solvency consequences before committing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-[2px] border border-line bg-ink px-3 py-1.5 text-xs text-paper hover:border-paper/40"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Preview
          </button>
          <button
            type="button"
            onClick={handleCommit}
            data-testid="commit-decision-btn"
            className="inline-flex items-center gap-1.5 rounded-[2px] bg-paper px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-2"
          >
            <Check className="h-3.5 w-3.5" /> Commit Decision to Scenario
          </button>
        </div>
      </section>

      {committedBanner && (
        <div className="rounded-md border border-emerald-500/30 bg-emerald-950/20 px-4 py-2.5 text-xs text-emerald-200">
          {committedBanner}
        </div>
      )}

      {/* Decision Levers Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Binary / Event Levers */}
        <section className="rounded-[2px] border border-line bg-ink-2 p-4 space-y-3">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Calendar &amp; Personnel Choices
          </h3>

          <div className="rounded border border-line bg-ink p-3">
            <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-200">
              <span>Enter an Additional Race Weekend</span>
              <input
                type="checkbox"
                checked={decision.addExtraRace}
                onChange={(e) =>
                  setDecision((d) => ({ ...d, addExtraRace: e.target.checked }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>
            {decision.addExtraRace && (
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label htmlFor="dec-extra-race-cost" className="text-[10px] text-mist">
                    Incremental Ops Surcharge Above Standard Round Cost ({cur})
                  </label>
                  <input
                    id="dec-extra-race-cost"
                    type="number"
                    min="0"
                    value={toMajor(decision.extraRaceCostMinor)}
                    onChange={(e) =>
                      setDecision((d) => ({
                        ...d,
                        extraRaceCostMinor: toMinor(Math.max(0, Number(e.target.value) || 0))
                      }))
                    }
                    className="mt-0.5 w-full rounded border border-slate-700 bg-ink-2 px-2 py-1 font-mono-num text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400">Event Date</label>
                  <input
                    type="date"
                    value={decision.extraRaceDate}
                    onChange={(e) =>
                      setDecision((d) => ({ ...d, extraRaceDate: e.target.value }))
                    }
                    className="mt-0.5 w-full rounded border border-slate-700 bg-ink-2 px-2 py-1 font-mono-num text-slate-100"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded border border-line bg-ink p-3">
            <label className="block text-xs font-medium text-slate-200" htmlFor="dec-skip-select">
              Skip an Existing Race Weekend / Test
            </label>
            <select
              id="dec-skip-select"
              value={decision.skipEventId ?? ''}
              onChange={(e) =>
                setDecision((d) => ({
                  ...d,
                  skipEventId: e.target.value || null
                }))
              }
              className="mt-1.5 w-full rounded border border-slate-700 bg-ink-2 px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="">None (Keep all active events)</option>
              {includedEvents.map((evt) => (
                <option key={evt.id} value={evt.id}>
                  Skip: {evt.name} ({evt.startDate})
                </option>
              ))}
            </select>
          </div>

          <div className="rounded border border-line bg-ink p-3">
            <label className="flex items-center justify-between gap-2 text-xs font-medium text-slate-200">
              <span>Hire Additional Race Engineer (Per Race Weekend)</span>
              <input
                type="checkbox"
                checked={decision.hireExtraEngineer}
                onChange={(e) =>
                  setDecision((d) => ({ ...d, hireExtraEngineer: e.target.checked }))
                }
                className="h-4 w-4 accent-amber-500"
              />
            </label>
            {decision.hireExtraEngineer && (
              <div className="mt-2">
                <label className="text-[10px] text-slate-400">
                  Retainer / Weekend ({cur})
                </label>
                <input
                  type="number"
                  min="0"
                  value={toMajor(decision.engineerPerEventCostMinor)}
                  onChange={(e) =>
                    setDecision((d) => ({
                      ...d,
                      engineerPerEventCostMinor: toMinor(Math.max(0, Number(e.target.value) || 0))
                    }))
                  }
                  className="mt-0.5 w-full rounded border border-slate-700 bg-ink-2 px-2 py-1 font-mono-num text-xs text-slate-100"
                />
              </div>
            )}
          </div>
        </section>

        {/* Continuous Sliders */}
        <section className="rounded-[2px] border border-line bg-ink-2 p-4 space-y-3">
          <h3 className="font-display text-sm font-semibold text-slate-100">
            Commercial, Logistics &amp; Testing Sliders
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SliderControl
              id="dec-sponsor-shift"
              label="Negotiate Sponsor Timing"
              min={-60}
              max={60}
              step={5}
              value={decision.sponsorTimingShiftDays}
              defaultValue={0}
              formatValue={(v) => (v < 0 ? `${v}d earlier` : v > 0 ? `+${v}d later` : 'No change')}
              onChange={(v) => setDecision((d) => ({ ...d, sponsorTimingShiftDays: v }))}
            />
            <SliderControl
              id="dec-contingency-inj"
              label="Contingency Capital Injection"
              min={0}
              max={injMaxMajor}
              step={Math.max(500, Math.round(injMaxMajor / 50))}
              value={Math.round(toMajor(decision.contingencyInjectionMinor))}
              defaultValue={0}
              formatValue={(v) => formatMoney(toMinor(v), cur, { compact: true })}
              onChange={(v) =>
                setDecision((d) => ({ ...d, contingencyInjectionMinor: toMinor(v) }))
              }
            />
            <SliderControl
              id="dec-tyre-supplier"
              label="Switch Tyre Supplier Delta"
              min={-25}
              max={25}
              step={5}
              value={decision.tyreSupplierDeltaPct}
              defaultValue={0}
              formatValue={(v) => (v > 0 ? `+${v}%` : `${v}%`)}
              onChange={(v) => setDecision((d) => ({ ...d, tyreSupplierDeltaPct: v }))}
            />
            <SliderControl
              id="dec-transport-delta"
              label="Transport / Accomm Switch"
              min={-30}
              max={30}
              step={5}
              value={decision.transportAccommDeltaPct}
              defaultValue={0}
              formatValue={(v) => (v > 0 ? `+${v}%` : `${v}%`)}
              onChange={(v) => setDecision((d) => ({ ...d, transportAccommDeltaPct: v }))}
            />
          </div>
          <SliderControl
            id="dec-extra-test"
            label="Add Incremental Testing Days"
            min={0}
            max={8}
            step={1}
            value={decision.extraTestingDays}
            defaultValue={0}
            formatValue={(v) => `+${v} days`}
            onChange={(v) => setDecision((d) => ({ ...d, extraTestingDays: v }))}
          />
        </section>
      </div>

      {/* Before vs After Impact Delta Matrix */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <h3 className="mb-3 font-display text-sm font-semibold text-slate-100">
          Pre-Commit Financial Consequence Preview
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-[10px] uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Financial Metric</th>
                <th className="py-2 pr-2 text-right">Baseline Plan</th>
                <th className="py-2 pr-2 text-right">With Decision</th>
                <th className="py-2 text-right">Net Impact (Δ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono-num">
              <tr>
                <td className="py-2 pr-2 font-sans text-slate-200">Total Season Budget</td>
                <td className="py-2 pr-2 text-right text-slate-400">
                  {formatMoney(preview.before.totalSeasonBudgetMinor, cur)}
                </td>
                <td className="py-2 pr-2 text-right text-slate-100">
                  {formatMoney(preview.after.totalSeasonBudgetMinor, cur)}
                </td>
                <td
                  className={`py-2 text-right ${
                    preview.deltaTotalCostMinor <= 0 ? 'text-emerald-400' : 'text-rose-300'
                  }`}
                >
                  {formatMoney(preview.deltaTotalCostMinor, cur, { showSign: true })}
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-2 font-sans text-slate-200">Operating Profit (P&amp;L)</td>
                <td className="py-2 pr-2 text-right text-slate-400">
                  {formatMoney(preview.before.operatingProfitMinor, cur, { showSign: true })}
                </td>
                <td className="py-2 pr-2 text-right text-slate-100">
                  {formatMoney(preview.after.operatingProfitMinor, cur, { showSign: true })}
                </td>
                <td
                  className={`py-2 text-right ${
                    preview.deltaOperatingProfitMinor >= 0 ? 'text-emerald-400' : 'text-rose-300'
                  }`}
                >
                  {formatMoney(preview.deltaOperatingProfitMinor, cur, { showSign: true })}
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-2 font-sans text-slate-200">Minimum Mid-Season Cash</td>
                <td className="py-2 pr-2 text-right text-slate-400">
                  {formatMoney(preview.before.minimumCashBalanceMinor, cur)}
                </td>
                <td
                  className={`py-2 pr-2 text-right font-semibold ${
                    preview.after.minimumCashBalanceMinor < 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {formatMoney(preview.after.minimumCashBalanceMinor, cur)}
                </td>
                <td
                  className={`py-2 text-right ${
                    preview.deltaMinCashMinor >= 0 ? 'text-emerald-400' : 'text-rose-300'
                  }`}
                >
                  {formatMoney(preview.deltaMinCashMinor, cur, { showSign: true })}
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-2 font-sans text-slate-200">Peak Funding Shortfall</td>
                <td className="py-2 pr-2 text-right text-slate-400">
                  {formatMoney(preview.before.peakFundingGapMinor, cur)}
                </td>
                <td className="py-2 pr-2 text-right text-amber-300">
                  {formatMoney(preview.after.peakFundingGapMinor, cur)}
                </td>
                <td
                  className={`py-2 text-right ${
                    preview.deltaPeakGapMinor <= 0 ? 'text-emerald-400' : 'text-rose-300'
                  }`}
                >
                  {formatMoney(preview.deltaPeakGapMinor, cur, { showSign: true })}
                </td>
              </tr>
              <tr>
                <td className="py-2 pr-2 font-sans text-slate-200">Season-End Closing Cash</td>
                <td className="py-2 pr-2 text-right text-slate-400">
                  {formatMoney(preview.before.projectedSeasonEndCashMinor, cur)}
                </td>
                <td className="py-2 pr-2 text-right text-sky-300">
                  {formatMoney(preview.after.projectedSeasonEndCashMinor, cur)}
                </td>
                <td
                  className={`py-2 text-right ${
                    preview.deltaEndCashMinor >= 0 ? 'text-emerald-400' : 'text-rose-300'
                  }`}
                >
                  {formatMoney(preview.deltaEndCashMinor, cur, { showSign: true })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <ChartCard
        title="Baseline vs. Proposed Decision Cash Trajectory"
        questionAnswered="How does this operational choice alter monthly cash liquidity relative to the current baseline?"
      >
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height={256}>
            <LineChart data={chartSeries} margin={{ top: 8, right: 16, left: 6, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} stroke="#334155" />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 10 }}
                stroke="#334155"
                tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
              />
              <Tooltip
                contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                formatter={(v: number, name: string) => [formatMoney(toMinor(v), cur), name]}
              />
              <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="4 4" />
              <Line
                type="monotone"
                dataKey="Baseline"
                stroke="#64748b"
                strokeDasharray="4 4"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="Proposed"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 2.5 }}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
};
