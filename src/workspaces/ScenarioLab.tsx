import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Dice5, RefreshCw, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ComposedChart,
  Area,
  Line
} from 'recharts';
import type { FinancialEvaluation, MonteCarloConfig, SeasonPlan } from '../engine/types';
import { formatMoney, toMajor, toMinor } from '../engine/money';
import {
  SCENARIO_PRESETS,
  applyScenarioPreset,
  comparePlans,
  computeSensitivityTornado
} from '../engine/scenarios';
import {
  buildDefaultMonteCarloConfig,
  runMonteCarloSimulation
} from '../engine/montecarlo';
import { ChartCard } from '../components/ChartCard';
import { SliderControl } from '../components/SliderControl';

export interface ScenarioLabProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
  onUpdateAssumptions: (patch: Partial<SeasonPlan['assumptions']>) => void;
  onApplyPlan: (nextPlan: SeasonPlan) => void;
}

export const ScenarioLab: React.FC<ScenarioLabProps> = ({
  plan,
  evaluation,
  onUpdateAssumptions,
  onApplyPlan
}) => {
  const cur = plan.baseCurrency;
  const a = plan.assumptions;

  const [selectedPresetIds, setSelectedPresetIds] = useState<string[]>([
    'base-case',
    'best-case',
    'worst-case',
    'sponsor-delay',
    'sponsor-withdrawal',
    'tyre-costs',
    'accident-shock',
    'race-cancellation'
  ]);

  const [mcConfig, setMcConfig] = useState<MonteCarloConfig>(() =>
    buildDefaultMonteCarloConfig(plan)
  );

  useEffect(() => {
    setMcConfig((prev) => ({
      ...buildDefaultMonteCarloConfig(plan),
      seed: prev.seed,
      iterations: prev.iterations
    }));
  }, [plan.id, plan.baseCurrency]);

  const comparisonRows = useMemo(() => {
    const items = selectedPresetIds
      .map((id) => {
        const preset = SCENARIO_PRESETS.find((p) => p.id === id);
        if (!preset) return null;
        return { label: preset.name, plan: preset.apply(plan) };
      })
      .filter((x): x is { label: string; plan: SeasonPlan } => x !== null);
    return comparePlans([{ label: 'Current Active', plan }, ...items]);
  }, [plan, selectedPresetIds]);

  const tornadoBars = useMemo(() => computeSensitivityTornado(plan), [plan]);

  const tornadoChartData = tornadoBars.map((b) => ({
    name: b.label,
    minVal: toMajor(Math.min(b.lowMinCashMinor, b.highMinCashMinor)),
    swing: toMajor(b.liquiditySwingMinor),
    lowMajor: toMajor(b.lowMinCashMinor),
    highMajor: toMajor(b.highMinCashMinor),
    lowLabel: b.lowLabel,
    highLabel: b.highLabel
  }));

  const mcResult = useMemo(
    () => runMonteCarloSimulation(plan, mcConfig),
    [plan, mcConfig]
  );

  const mcFanData = mcResult.fanChartSeries.map((pt) => ({
    label: pt.periodLabel,
    p10: toMajor(pt.p10Minor),
    p50: toMajor(pt.p50Minor),
    p90: toMajor(pt.p90Minor),
    bandRange: [toMajor(pt.p10Minor), toMajor(pt.p90Minor)],
    deterministic: toMajor(pt.deterministicMinor)
  }));

  const shockMaxMajor = Math.max(
    100_000,
    Math.round(toMajor(evaluation.totalSeasonBudgetMinor) * 0.25)
  );

  return (
    <div className="space-y-5">
      {/* 13+ Stress Presets Bar */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-paper">
              Scenario Stress Presets (Click to Load into Active Model)
            </h2>
            <p className="text-xs text-mist">
              Instantly apply single-shock or multi-factor stress scenarios and compare against baseline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onApplyPlan(applyScenarioPreset(plan, 'base-case'))}
            className="inline-flex items-center gap-1 rounded-[2px] border border-slate-700 bg-ink px-2.5 py-1 text-xs text-slate-200 hover:border-amber-500/50"
          >
            <RefreshCw className="h-3 w-3" /> Reset Base Case
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCENARIO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPlan(preset.apply(plan))}
              title={preset.description}
              className="rounded-[2px] border border-slate-700 bg-ink px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/60 hover:text-amber-200"
            >
              {preset.name}
            </button>
          ))}
        </div>

        {/* Fine-Grained Scenario Sliders */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SliderControl
            id="scen-sponsor-delay"
            label="Sponsor Delay / Acceleration"
            min={-60}
            max={90}
            step={5}
            value={a.sponsorDelayDays}
            defaultValue={0}
            formatValue={(v) => (v > 0 ? `+${v}d` : `${v}d`)}
            onChange={(v) => onUpdateAssumptions({ sponsorDelayDays: v })}
          />
          <SliderControl
            id="scen-prize-mult"
            label="Prize Money Realisation"
            min={0}
            max={150}
            step={10}
            value={a.prizeMoneyMultiplierPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            onChange={(v) => onUpdateAssumptions({ prizeMoneyMultiplierPct: v })}
          />
          <SliderControl
            id="scen-fx-shock"
            label="Foreign Exchange Shock"
            min={-20}
            max={25}
            step={1}
            value={a.fxShockPct}
            defaultValue={0}
            formatValue={(v) => (v > 0 ? `+${v}%` : `${v}%`)}
            onChange={(v) => onUpdateAssumptions({ fxShockPct: v })}
          />
          <SliderControl
            id="scen-accident-shock"
            label="Mid-Season Crash Shock"
            min={0}
            max={shockMaxMajor}
            step={Math.max(500, Math.round(shockMaxMajor / 50))}
            value={Math.round(toMajor(a.accidentDamageReserveMinor))}
            defaultValue={0}
            formatValue={(v) => formatMoney(toMinor(v), cur, { compact: true })}
            onChange={(v) => onUpdateAssumptions({ accidentDamageReserveMinor: toMinor(v) })}
          />
          <SliderControl
            id="scen-unexpected-maint"
            label="Unexpected Maintenance"
            min={0}
            max={shockMaxMajor}
            step={Math.max(500, Math.round(shockMaxMajor / 50))}
            value={Math.round(toMajor(a.unexpectedMaintenanceMinor))}
            defaultValue={0}
            formatValue={(v) => formatMoney(toMinor(v), cur, { compact: true })}
            onChange={(v) => onUpdateAssumptions({ unexpectedMaintenanceMinor: toMinor(v) })}
          />
        </div>
      </section>

      {/* Multi-Scenario Comparison Matrix */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-paper">
            Side-by-Side Scenario Comparison Matrix
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {SCENARIO_PRESETS.map((p) => {
              const active = selectedPresetIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    setSelectedPresetIds((prev) =>
                      prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                    )
                  }
                  className={`rounded-[2px] px-2 py-0.5 text-[10px] font-medium ${
                    active ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'bg-slate-800 text-mist'
                  }`}
                >
                  {p.name.split('(')[0].trim()}
                </button>
              );
            })}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-[10px] uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Scenario</th>
                <th className="py-2 pr-2 text-right">Total Budget</th>
                <th className="py-2 pr-2 text-right">Operating Profit</th>
                <th className="py-2 pr-2 text-right">Min Cash Balance</th>
                <th className="py-2 pr-2 text-right">Peak Shortfall</th>
                <th className="py-2 pr-2 text-right">Season-End Cash</th>
                <th className="py-2 text-right">First Shortfall</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono-num">
              {comparisonRows.map((row) => (
                <tr key={row.label} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-2 font-sans font-medium text-slate-200">{row.label}</td>
                  <td className="py-2 pr-2 text-right text-slate-200">
                    {formatMoney(row.totalBudgetMinor, cur)}
                  </td>
                  <td
                    className={`py-2 pr-2 text-right ${
                      row.operatingProfitMinor >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatMoney(row.operatingProfitMinor, cur, { showSign: true })}
                  </td>
                  <td
                    className={`py-2 pr-2 text-right font-semibold ${
                      row.minimumCashBalanceMinor < 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {formatMoney(row.minimumCashBalanceMinor, cur)}
                  </td>
                  <td className="py-2 pr-2 text-right text-amber-300">
                    {formatMoney(row.peakFundingGapMinor, cur)}
                  </td>
                  <td
                    className={`py-2 pr-2 text-right ${
                      row.projectedSeasonEndCashMinor >= 0 ? 'text-sky-300' : 'text-rose-400'
                    }`}
                  >
                    {formatMoney(row.projectedSeasonEndCashMinor, cur)}
                  </td>
                  <td className="py-2 text-right text-mist">
                    {row.dateOfFirstShortfall ?? 'Solvent'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tornado Sensitivity + Monte Carlo Fan Chart */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ChartCard
          title="One-at-a-Time Tornado Sensitivity (Ranked by Liquidity Swing)"
          questionAnswered="Which operational or financial assumption causes the largest swing in minimum mid-season cash?"
          rightSlot={<Flame className="h-4 w-4 text-amber-400" />}
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height={288}>
              <BarChart
                data={tornadoChartData}
                layout="vertical"
                margin={{ top: 8, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  stroke="#334155"
                  tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  tick={{ fill: '#cbd5e1', fontSize: 11 }}
                  stroke="#334155"
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                  formatter={(v: number, _name, item) => [
                    `Swing: ${formatMoney(toMinor(v), cur)} (${item.payload.lowLabel} → ${item.payload.highLabel})`,
                    item.payload.name
                  ]}
                />
                <Bar dataKey="swing" name="Liquidity Swing" fill="#f59e0b" radius={[0, 4, 4, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Seeded Monte Carlo Cash Fan Chart (P10 / P50 / P90)"
          questionAnswered="Across random crash, tyre, travel, and sponsor-delay outcomes, what is our downside liquidity risk?"
          rightSlot={
            <div className="flex items-center gap-2 text-xs">
              <Dice5 className="h-4 w-4 text-sky-400" />
              <label className="text-mist" htmlFor="mc-seed">Seed:</label>
              <input
                id="mc-seed"
                type="number"
                value={mcConfig.seed}
                onChange={(e) =>
                  setMcConfig((c) => ({ ...c, seed: Math.max(1, Number(e.target.value) || 42) }))
                }
                className="w-16 rounded-[2px] border border-slate-700 bg-ink px-1.5 py-0.5 font-mono-num text-xs text-paper"
              />
            </div>
          }
          footerNote={`Seed=${mcResult.config.seed} • ${mcResult.config.iterations} runs • Shortfall: ${mcResult.probShortfallPct}% (95% CI: ${mcResult.probShortfallCi95?.[0] ?? mcResult.probShortfallPct}%–${mcResult.probShortfallCi95?.[1] ?? mcResult.probShortfallPct}%) • Gap CVaR95: ${formatMoney(mcResult.cvar95GapMinor ?? 0, cur)}`}
        >
          <ul aria-label="Monte Carlo chart legend" className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist">
            <li><span aria-hidden="true" className="text-paper">■ </span>P10–P90 interval</li>
            <li><span aria-hidden="true" className="text-paper">━ </span>P50 median</li>
            <li><span aria-hidden="true" className="text-signal">┄ </span>Deterministic base</li>
          </ul>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height={288}>
              <ComposedChart data={mcFanData} margin={{ top: 8, right: 16, left: 6, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" tick={{ fill: '#94a3b8', fontSize: 10 }} stroke="#334155" />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  stroke="#334155"
                  tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                  formatter={(value, name) => {
                    const money = (amount: number | string) => formatMoney(toMinor(Number(amount)), cur);
                    return [Array.isArray(value) ? value.map(money).join(' – ') : money(value), name];
                  }}
                />
                <ReferenceLine y={0} stroke="#8c8c94" strokeDasharray="4 4" />
                <Area type="linear" dataKey="bandRange" name="P10–P90" stroke="none" fill="#f3f2ee" fillOpacity={0.18} isAnimationActive={false} />
                <Line type="linear" dataKey="p50" name="P50 Median" stroke="#f3f2ee" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                <Line type="linear" dataKey="deterministic" name="Deterministic Base" stroke="#ff3d1f" strokeDasharray="3 3" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Monte Carlo Sliders + Limitations */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-paper">
            Monte Carlo Distribution Parameters &amp; Tail Metrics
          </h3>
          <div className="flex flex-wrap gap-2 font-mono-num text-xs">
            <span className="rounded-[2px] border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-300">
              P(Cash &lt; 0): {mcResult.probShortfallPct}% [{mcResult.probShortfallCi95?.[0] ?? mcResult.probShortfallPct}%–{mcResult.probShortfallCi95?.[1] ?? mcResult.probShortfallPct}%]
            </span>
            <span className="rounded-[2px] border border-signal/40 bg-signal/10 px-2.5 py-1 text-paper">
              Gap VaR95 / CVaR95: {formatMoney(mcResult.var95GapMinor ?? 0, cur)} / {formatMoney(mcResult.cvar95GapMinor ?? 0, cur)}
            </span>
            <span className="rounded-[2px] border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300">
              P(Breach Reserve): {mcResult.probReserveBreachPct}%
            </span>
            <span className="rounded-[2px] border border-slate-700 bg-ink px-2.5 py-1 text-slate-200">
              P10 Min Cash: {formatMoney(mcResult.p10MinCashMinor, cur)}
            </span>
            <span className="rounded-[2px] border border-slate-700 bg-ink px-2.5 py-1 text-slate-200">
              P50 Min Cash: {formatMoney(mcResult.p50MinCashMinor, cur)}
            </span>
          </div>
        </div>

        {/* Iman-Conover & Gullwing Insurance Scientific Toggles */}
        <div className="flex flex-wrap items-center gap-3 rounded-[2px] border border-line bg-ink p-2.5 text-xs">
          <label className="flex cursor-pointer items-center gap-2 text-slate-200">
            <input
              type="checkbox"
              checked={mcConfig.enableImanConover !== false}
              onChange={(e) =>
                setMcConfig((c) => ({ ...c, enableImanConover: e.target.checked }))
              }
              className="accent-signal"
            />
            <span>Iman-Conover (1982) Correlated Risk Factors</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-slate-200">
            <input
              type="checkbox"
              checked={mcConfig.enableInsurancePolicy === true}
              onChange={(e) =>
                setMcConfig((c) => ({ ...c, enableInsurancePolicy: e.target.checked }))
              }
              className="accent-signal"
            />
            <span>Gullwing Track Insurance (50% Labour Cap + 35d Claim Lag)</span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <SliderControl
            id="mc-iterations"
            label="Iterations"
            min={200}
            max={2000}
            step={100}
            value={mcConfig.iterations}
            onChange={(v) => setMcConfig((c) => ({ ...c, iterations: v }))}
          />
          <SliderControl
            id="mc-crash-prob"
            label="Crash Prob / Round"
            min={0}
            max={60}
            step={5}
            value={mcConfig.crashProbabilityPerRoundPct}
            formatValue={(v) => `${v}%`}
            onChange={(v) => setMcConfig((c) => ({ ...c, crashProbabilityPerRoundPct: v }))}
          />
          <SliderControl
            id="mc-tyre-vol"
            label="Tyre Cost Band (+/-)"
            min={0}
            max={35}
            step={1}
            value={mcConfig.tyreVolatilityPct}
            formatValue={(v) => `±${v}%`}
            onChange={(v) => setMcConfig((c) => ({ ...c, tyreVolatilityPct: v }))}
          />
          <SliderControl
            id="mc-sponsor-delay"
            label="Sponsor Delay StdDev"
            min={0}
            max={45}
            step={3}
            value={mcConfig.sponsorDelayStdDays}
            formatValue={(v) => `${v}d`}
            onChange={(v) => setMcConfig((c) => ({ ...c, sponsorDelayStdDays: v }))}
          />
          <SliderControl
            id="mc-sponsor-default"
            label="Tranche Default Prob"
            min={0}
            max={30}
            step={2}
            value={mcConfig.sponsorDefaultProbabilityPct}
            formatValue={(v) => `${v}%`}
            onChange={(v) => setMcConfig((c) => ({ ...c, sponsorDefaultProbabilityPct: v }))}
          />
        </div>

        {mcResult.spearmanSensitivities && mcResult.spearmanSensitivities.length > 0 && (
          <ChartCard
            title="Spearman Rank Correlation Sensitivity Drivers"
            questionAnswered="Which random risk variable has the strongest monotonic rank impact on peak liquidity stress (-MinCash)?"
            footerNote="Values near +1.0 indicate variables strongly driving downside liquidity crises across correlated LHS draws."
          >
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height={224}>
                <BarChart
                  data={mcResult.spearmanSensitivities.map((s) => ({
                    driver: s.driver,
                    rho: Number(s.correlation.toFixed(3))
                  }))}
                  layout="vertical"
                  margin={{ top: 6, right: 24, left: 16, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    type="number"
                    domain={[-0.2, 1]}
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    stroke="#334155"
                  />
                  <YAxis
                    type="category"
                    dataKey="driver"
                    width={175}
                    tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    stroke="#334155"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111114',
                      borderColor: 'rgba(243, 242, 238, 0.2)',
                      borderRadius: '2px',
                      fontSize: '12px'
                    }}
                    formatter={(v: number) => [`ρ = ${v.toFixed(3)}`, 'Spearman Rank Corr']}
                  />
                  <ReferenceLine x={0} stroke="#475569" />
                  <Bar
                    dataKey="rho"
                    name="Spearman ρ"
                    fill="#ff3d1f"
                    radius={[0, 3, 3, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}

        <div className="rounded-[2px] border border-line bg-ink p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
            <AlertCircle className="h-3.5 w-3.5" />
            Probabilistic Forecast Limitations (Transparency Statement)
          </div>
          <ul className="list-disc space-y-1 pl-4 text-[11px] text-mist">
            {mcResult.limitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
