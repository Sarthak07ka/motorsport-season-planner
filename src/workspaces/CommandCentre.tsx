import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  ShieldAlert
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  BarChart,
  Cell
} from 'recharts';
import type {
  CalculatedRecommendation,
  FinancialEvaluation,
  FinancialRiskItem,
  SeasonPlan
} from '../engine/types';
import { formatMoney, toMajor, toMinor } from '../engine/money';
import { ALL_SAMPLE_TEMPLATES } from '../data/templates';
import { MetricCard } from '../components/MetricCard';
import { ChartCard } from '../components/ChartCard';
import { SliderControl } from '../components/SliderControl';
import { ProvenanceBadge } from '../components/ProvenanceBadge';

export interface CommandCentreProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
  risks: FinancialRiskItem[];
  recommendations: CalculatedRecommendation[];
  onUpdateAssumptions: (patch: Partial<SeasonPlan['assumptions']>) => void;
  onResetAssumptions: () => void;
  onNavigate: (tab: string) => void;
}

export const CommandCentre: React.FC<CommandCentreProps> = ({
  plan,
  evaluation,
  risks,
  recommendations,
  onUpdateAssumptions,
  onResetAssumptions,
  onNavigate
}) => {
  const cur = plan.baseCurrency;
  const a = plan.assumptions;

  const monthlyChartData = evaluation.monthlyCashFlow.map((m) => ({
    label: m.label,
    closingMajor: toMajor(m.closingCashMinor),
    reserveAdjustedMajor: toMajor(m.reserveAdjustedClosingMinor),
    receiptsMajor: toMajor(m.receiptsMinor),
    paymentsMajor: toMajor(m.paymentsMinor)
  }));

  const fundingStackData = [
    {
      name: 'Funding Stack',
      Received: toMajor(evaluation.funding.receivedMinor),
      Contracted: toMajor(evaluation.funding.outstandingContractedMinor),
      'Risk-Weighted Upside': toMajor(
        Math.max(
          0,
          evaluation.funding.expectedRiskAdjustedMinor - evaluation.funding.contractedCommittedMinor
        )
      ),
      'Total Budget Cost': toMajor(evaluation.totalSeasonBudgetMinor)
    }
  ];

  const topCategories = evaluation.categoryBreakdown.slice(0, 7).map((c) => ({
    name: c.label.length > 22 ? `${c.label.slice(0, 20)}…` : c.label,
    fullLabel: c.label,
    budgetMajor: toMajor(c.budgetedMinor),
    sharePct: c.sharePct
  }));

  const templateOpeningMinor =
    ALL_SAMPLE_TEMPLATES.find((t) => t.id === plan.id)?.assumptions.openingCashMinor;
  const openingMaxMajor = Math.max(500_000, Math.round(toMajor(evaluation.totalSeasonBudgetMinor) * 0.5));
  const reserveMaxMajor = Math.max(200_000, Math.round(toMajor(evaluation.totalSeasonBudgetMinor) * 0.25));

  return (
    <div className="space-y-5">
      {/* Case Study / Provenance Context Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-[2px] border px-4 py-3 ${
          evaluation.solventFullSeason
            ? 'border-emerald-500/30 bg-emerald-950/20'
            : 'border-amber-500/40 bg-amber-950/20'
        }`}
      >
        <div className="flex items-start gap-3">
          {evaluation.solventFullSeason ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                {plan.templateBadge}
              </span>
              <span className="text-xs text-mist">• {plan.championshipName}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
              {evaluation.operatingProfitMinor > 0 && !evaluation.solventFullSeason ? (
                <>
                  <strong className="text-amber-300">Profitability vs. Liquidity Divergence:</strong>{' '}
                  Projected Operating Profit is{' '}
                  <span className="font-mono-num text-emerald-300">
                    {formatMoney(evaluation.operatingProfitMinor, cur, { showSign: true })}
                  </span>{' '}
                  and Season-End Cash is{' '}
                  <span className="font-mono-num text-emerald-300">
                    {formatMoney(evaluation.projectedSeasonEndCashMinor, cur, { showSign: true })}
                  </span>
                  , yet cash troughs at{' '}
                  <span className="font-mono-num font-semibold text-rose-300">
                    {formatMoney(evaluation.minimumCashBalanceMinor, cur)}
                  </span>{' '}
                  on <span className="font-mono-num">{evaluation.minimumCashDate}</span> (first shortfall{' '}
                  <span className="font-mono-num">{evaluation.dateOfFirstShortfall}</span>).
                </>
              ) : evaluation.solventFullSeason ? (
                <>
                  Program remains cash-solvent across every race weekend with minimum balance{' '}
                  <span className="font-mono-num text-emerald-300">
                    {formatMoney(evaluation.minimumCashBalanceMinor, cur)}
                  </span>{' '}
                  on <span className="font-mono-num">{evaluation.minimumCashDate}</span>.
                </>
              ) : (
                <>
                  Operating deficit ({formatMoney(evaluation.operatingProfitMinor, cur)}) and cash shortfall ({formatMoney(evaluation.minimumCashBalanceMinor, cur)}). Review funding or calendar scope.
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('cashflow')}
            className="inline-flex items-center gap-1.5 rounded-[2px] border border-slate-700 bg-ink px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/50 hover:text-amber-200"
          >
            Inspect Cash Ledger <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid items-start gap-3 sm:grid-cols-3">
        <MetricCard
          testId="kpi-min-cash"
          featured
          label="Min Projected Cash"
          value={formatMoney(evaluation.minimumCashBalanceMinor, cur)}
          sublabel={`Trough date: ${evaluation.minimumCashDate}`}
          tone={evaluation.minimumCashBalanceMinor < 0 ? 'negative' : 'positive'}
          meaning="Lowest end-of-day cash balance reached at any point in the season. Reveals mid-season liquidity squeezes."
          formula="MIN_t(Opening Cash + Cumulative Net Cash Flow_t)"
        />
        <MetricCard
          testId="kpi-shortfall-date"
          label="First Shortfall"
          value={evaluation.dateOfFirstShortfall ?? 'None'}
          sublabel={
            evaluation.peakFundingGapMinor > 0
              ? `Deficit: ${formatMoney(evaluation.peakFundingGapMinor, cur)}`
              : 'Zero cash deficit'
          }
          tone={evaluation.dateOfFirstShortfall ? 'warning' : 'positive'}
          meaning="First calendar date when cumulative cash falls below zero."
          formula="MIN(t where Closing Cash_t < 0)"
        />
        <MetricCard
          testId="kpi-season-end-balance"
          label="Projected Season-End"
          value={formatMoney(evaluation.projectedSeasonEndCashMinor, cur)}
          sublabel={`Net Flow: ${formatMoney(evaluation.totalCashReceiptsMinor - evaluation.totalCashPaymentsMinor, cur, { showSign: true, compact: true })}`}
          tone={evaluation.projectedSeasonEndCashMinor >= 0 ? 'positive' : 'negative'}
          meaning="Projected closing bank balance after all scheduled season receipts and payments settle."
          formula="Opening Cash + Total Receipts − Total Payments"
        />
      </div>

      {/* Live Interactive Telemetry Sliders */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-sm font-semibold text-paper">
              Live Assumption Controls (Instant Recalculation)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[11px] text-mist" htmlFor="cash-mode-select">
              Cash Recognition:
            </label>
            <select
              id="cash-mode-select"
              value={a.cashRecognitionMode}
              onChange={(e) =>
                onUpdateAssumptions({
                  cashRecognitionMode: e.target.value as SeasonPlan['assumptions']['cashRecognitionMode']
                })
              }
              className="rounded-[2px] border border-slate-700 bg-ink px-2 py-1 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
            >
              <option value="contracted_only">Contracted Cash Only</option>
              <option value="risk_adjusted">Risk-Adjusted (Confidence Weighted)</option>
              <option value="all_projected">All Projected (Unadjusted)</option>
            </select>
            <button
              type="button"
              onClick={onResetAssumptions}
              className="rounded-[2px] border border-slate-700 bg-ink px-2.5 py-1 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
            >
              Reset Levers
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <SliderControl
            id="slider-opening-cash"
            label="Opening Cash"
            min={0}
            max={openingMaxMajor}
            step={Math.max(500, Math.round(openingMaxMajor / 100))}
            value={Math.round(toMajor(a.openingCashMinor))}
            defaultValue={
              templateOpeningMinor !== undefined ? Math.round(toMajor(templateOpeningMinor)) : undefined
            }
            formatValue={(v) => formatMoney(toMinor(v), cur, { compact: true })}
            onChange={(v) => onUpdateAssumptions({ openingCashMinor: toMinor(v) })}
          />
          <SliderControl
            id="slider-sponsor-timing"
            label="Sponsor Timing Shift"
            min={-60}
            max={90}
            step={5}
            value={a.sponsorDelayDays}
            defaultValue={0}
            formatValue={(v) => (v > 0 ? `+${v}d` : v < 0 ? `${v}d` : '0d')}
            hint="Neg = earlier receipt"
            onChange={(v) => onUpdateAssumptions({ sponsorDelayDays: v })}
          />
          <SliderControl
            id="slider-tyre-mult"
            label="Tyre Cost Multiplier"
            min={75}
            max={150}
            step={5}
            value={a.tyreCostMultiplierPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            onChange={(v) => onUpdateAssumptions({ tyreCostMultiplierPct: v })}
          />
          <SliderControl
            id="slider-travel-mult"
            label="Travel & Freight"
            min={75}
            max={150}
            step={5}
            value={a.travelFreightMultiplierPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            onChange={(v) => onUpdateAssumptions({ travelFreightMultiplierPct: v })}
          />
          <SliderControl
            id="slider-sponsor-survival"
            label="Primary Sponsor"
            min={0}
            max={100}
            step={10}
            value={a.primarySponsorSurvivalPct}
            defaultValue={100}
            formatValue={(v) => `${v}%`}
            hint="Unpaid tranche survival"
            onChange={(v) => onUpdateAssumptions({ primarySponsorSurvivalPct: v })}
          />
          <SliderControl
            id="slider-reserve-target"
            label="Reserve Target"
            min={0}
            max={reserveMaxMajor}
            step={Math.max(250, Math.round(reserveMaxMajor / 80))}
            value={Math.round(toMajor(a.contingencyReserveTargetMinor))}
            formatValue={(v) => formatMoney(toMinor(v), cur, { compact: true })}
            onChange={(v) => onUpdateAssumptions({ contingencyReserveTargetMinor: toMinor(v) })}
          />
        </div>
      </section>

      {/* Executive KPI Telemetry Grid (All 14 Required Metrics) */}
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <MetricCard
          testId="kpi-total-budget"
          label="Total Season Budget"
          value={formatMoney(evaluation.totalSeasonBudgetMinor, cur)}
          sublabel={`OpEx ${formatMoney(evaluation.projectedOpexMinor, cur, { compact: true })} • CapEx ${formatMoney(evaluation.projectedCapexMinor, cur, { compact: true })}`}
          meaning="Total projected cash expenditure across all active events, fixed obligations, CapEx, and scenario reserves."
          formula="SUM(OpEx Outflows) + SUM(CapEx Outflows)"
        />
        <MetricCard
          testId="kpi-committed-funding"
          label="Committed Funding"
          value={formatMoney(evaluation.funding.contractedCommittedMinor, cur)}
          sublabel={`Received ${formatMoney(evaluation.funding.receivedMinor, cur, { compact: true })}`}
          tone="info"
          meaning="Legally contracted or already-received capital. Excludes speculative targets or uncontracted prize pools."
          formula="Received Cash + Contracted Unpaid Tranches"
        />
        <MetricCard
          testId="kpi-expected-revenue"
          label="Expected Revenue"
          value={formatMoney(evaluation.funding.expectedRiskAdjustedMinor, cur)}
          sublabel={`Speculative: ${formatMoney(evaluation.funding.speculativeUncontractedMinor, cur, { compact: true })}`}
          tone="default"
          meaning="Confidence-weighted total season revenue incorporating contracted commitments plus probability-adjusted commercial income."
          formula="Received + SUM(Outstanding × Confidence%)"
        />
        <MetricCard
          testId="kpi-projected-opex"
          label="Projected OpEx"
          value={formatMoney(evaluation.projectedOpexMinor, cur)}
          sublabel={`Operating Profit: ${formatMoney(evaluation.operatingProfitMinor, cur, { showSign: true, compact: true })}`}
          tone={evaluation.operatingProfitMinor >= 0 ? 'positive' : 'negative'}
          meaning="Season operating costs excluding capital asset purchases (CapEx). Determines Season P&L Profitability."
          formula="Total Outflows − CapEx Asset Purchases"
        />
        <MetricCard
          testId="kpi-opening-cash"
          label="Current Available Cash"
          value={formatMoney(evaluation.openingCashMinor, cur)}
          sublabel={`As of ${plan.assumptions.asOfDate}`}
          meaning="Liquid cash balance on hand at the start of the planning window before seasonal inflows/outflows."
          formula="User Opening Treasury Balance"
          provenance="user_entered"
        />
        <MetricCard
          testId="kpi-peak-shortfall"
          label="Peak Funding Req."
          value={formatMoney(evaluation.peakFundingGapMinor, cur)}
          sublabel={`Incl. Reserve: ${formatMoney(evaluation.additionalCapitalRequiredMinor, cur, { compact: true })}`}
          tone={evaluation.peakFundingGapMinor > 0 ? 'negative' : 'positive'}
          meaning="Maximum bridge financing or accelerated sponsor cash required to prevent a mid-season cash deficit below zero."
          formula="MAX(0, −Minimum Projected Cash)"
        />
        <MetricCard
          testId="kpi-runway"
          label="Financial Runway"
          value={
            evaluation.financialRunwayDays === null
              ? 'Full Season'
              : `${evaluation.financialRunwayDays} days`
          }
          sublabel={
            evaluation.financialRunwayDays === null
              ? 'Solvency maintained'
              : `From ${plan.assumptions.asOfDate}`
          }
          tone={evaluation.financialRunwayDays === null ? 'positive' : 'warning'}
          meaning="Number of calendar days from the as-of date until projected cash hits zero without bridging capital."
          formula="First Shortfall Date − As-Of Date"
        />
        <MetricCard
          testId="kpi-utilisation"
          label="Budget Utilisation"
          value={`${evaluation.budgetUtilisationPct}%`}
          sublabel={`Paid: ${formatMoney(evaluation.actualPaidToDateMinor, cur, { compact: true })}`}
          meaning="Share of total season budget already disbursed as actual paid cash outflows."
          formula="(Actual Paid / Total Season Budget) × 100"
        />
        <MetricCard
          testId="kpi-contingency"
          label="Contingency Reserve"
          value={formatMoney(evaluation.reserveTargetMinor, cur)}
          sublabel={`Reserve Min Cash: ${formatMoney(evaluation.reserveAdjustedMinCashMinor, cur, { compact: true })}`}
          tone={evaluation.reserveAdjustedMinCashMinor < 0 ? 'warning' : 'positive'}
          meaning="Minimum liquidity floor reserved for crash damage, rebuilds, or sponsor delays."
          formula="Target Reserve Buffer + Dedicated Crash Escrow"
        />
        <MetricCard
          testId="kpi-risk-count"
          label="Financial Risks"
          value={`${risks.filter((r) => r.severity === 'critical' || r.severity === 'high').length} High / ${risks.length} Total`}
          sublabel={risks[0]?.title ?? 'Low risk profile'}
          tone={
            risks.some((r) => r.severity === 'critical')
              ? 'negative'
              : risks.length > 0
              ? 'warning'
              : 'positive'
          }
          meaning="Count of deterministic financial, concentration, FX, and liquidity risks flagged by the Risk Engine."
          formula="COUNT(Triggered Deterministic Risk Rules)"
        />
        <MetricCard
          testId="kpi-obligations"
          label="Upcoming Payments"
          value={`${evaluation.upcomingObligations.length} Queued`}
          sublabel={
            evaluation.upcomingObligations[0]
              ? `Next: ${evaluation.upcomingObligations[0].date} (${formatMoney(evaluation.upcomingObligations[0].amountMinor, cur, { compact: true })})`
              : 'No pending outflows'
          }
          meaning="Chronological near-term cash outflows scheduled on or after the season as-of date."
          formula="FILTER(Outflows where Date >= As-Of Date)"
        />
      </div>

      {/* Primary Charts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartCard
            title="Monthly Cash-Flow Trajectory & Mid-Season Liquidity Trough"
            questionAnswered="Does positive full-season profitability mask a mid-season cash crunch below zero or the contingency floor?"
            footerNote={`Daily cash trough: ${formatMoney(evaluation.minimumCashBalanceMinor, cur)} on ${evaluation.minimumCashDate}. Reserve target: ${formatMoney(evaluation.reserveTargetMinor, cur)}.`}
          >
            <ul aria-label="Cash-flow chart legend" className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mist">
              <li><span aria-hidden="true" className="text-emerald-400">■ </span>Receipts</li>
              <li><span aria-hidden="true" className="text-signal">■ </span>Payments</li>
              <li><span aria-hidden="true" className="text-paper">● </span>Month-end cash</li>
              <li><span aria-hidden="true" className="text-signal">┄ </span>Zero cash</li>
              <li><span aria-hidden="true" className="text-amber-400">┄ </span>Reserve target</li>
            </ul>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height={288}>
                <ComposedChart data={monthlyChartData} margin={{ top: 10, right: 16, left: 6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="cashFillGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f3f2ee" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#f3f2ee" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" minTickGap={14} tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="#334155" />
                  <YAxis
                    width={76}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    stroke="#334155"
                    tickFormatter={(val) => formatMoney(toMinor(val), cur, { compact: true })}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111114',
                      borderColor: 'rgba(243, 242, 238, 0.2)',
                      borderRadius: '2px',
                      fontSize: '12px'
                    }}
                    formatter={(val: number, name: string) => [
                      formatMoney(toMinor(val), cur),
                      name
                    ]}
                  />
                  <ReferenceLine y={0} stroke="#ff3d1f" strokeDasharray="4 4" strokeWidth={1.5} />
                  <ReferenceLine
                    y={toMajor(evaluation.reserveTargetMinor)}
                    stroke="#f59e0b"
                    strokeDasharray="3 3"
                  />
                  <Bar dataKey="receiptsMajor" name="Cash Receipts" fill="#10b981" fillOpacity={0.55} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="paymentsMajor" name="Cash Payments" fill="#ff3d1f" fillOpacity={0.45} radius={[3, 3, 0, 0]} isAnimationActive={false} />
                  <Area
                    type="linear"
                    dot={{ r: 3, fill: "#f3f2ee", strokeWidth: 0 }}
                    dataKey="closingMajor"
                    name="Closing Cash Balance"
                    stroke="#f3f2ee"
                    strokeWidth={2.5}
                    fill="url(#cashFillGrad)"
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <ChartCard
          title="Top Expense Categories"
          questionAnswered="Which operational cost centers absorb the largest share of season capital?"
        >
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height={288}>
              <BarChart
                data={topCategories}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 6, bottom: 0 }}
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
                  width={142}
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
                  formatter={(val: number, _name, item) => [
                    `${formatMoney(toMinor(val), cur)} (${item.payload.sharePct}%)`,
                    item.payload.fullLabel
                  ]}
                />
                <Bar dataKey="budgetMajor" radius={[0, 4, 4, 0]} isAnimationActive={false}>
                  {topCategories.map((_entry, idx) => (
                    <Cell key={idx} fill={idx === 0 ? '#f59e0b' : idx < 3 ? '#38bdf8' : '#64748b'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Funding Certainty Stack + Risks & Obligations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <ChartCard
          title="Funding Certainty vs. Total Cost"
          questionAnswered="How much of the season budget is covered by received and legally contracted funds?"
        >
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height={208}>
              <BarChart data={fundingStackData} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} stroke="#334155" />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  stroke="#334155"
                  tickFormatter={(v) => formatMoney(toMinor(v), cur, { compact: true })}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#111114', borderColor: 'rgba(243, 242, 238, 0.2)', borderRadius: '2px', fontSize: '12px' }}
                  formatter={(v: number, name: string) => [formatMoney(toMinor(v), cur), name]}
                />
                <Bar dataKey="Received" stackId="a" fill="#10b981" isAnimationActive={false} />
                <Bar dataKey="Contracted" stackId="a" fill="#38bdf8" isAnimationActive={false} />
                <Bar dataKey="Risk-Weighted Upside" stackId="a" fill="#f59e0b" isAnimationActive={false} />
                <Bar dataKey="Total Budget Cost" fill="#64748b" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <section className="rounded-[2px] border border-line bg-ink-2 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <h3 className="font-display text-sm font-semibold text-paper">
                Top Risks &amp; Actionable Fixes
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('risk')}
              className="text-xs font-medium text-amber-400 hover:text-amber-300"
            >
              Open Risk Engine →
            </button>
          </div>
          <div className="space-y-2.5">
            {risks.slice(0, 3).map((r) => (
              <div
                key={r.id}
                className="rounded-[2px] border border-line bg-ink p-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200">{r.title}</span>
                  <span
                    className={`rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                      r.severity === 'critical'
                        ? 'bg-rose-500/20 text-rose-300'
                        : r.severity === 'high'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-sky-500/20 text-sky-300'
                    }`}
                  >
                    {r.severity}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-mist">{r.description}</p>
              </div>
            ))}
            {recommendations[0] && (
              <div className="rounded-[2px] border border-emerald-500/30 bg-emerald-950/20 p-2.5 text-xs">
                <div className="font-semibold text-emerald-300">
                  Top Computed Mitigation: {recommendations[0].title}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  {recommendations[0].impactSummary}
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-[2px] border border-line bg-ink-2 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-paper">
              Upcoming Payment Obligations
            </h3>
            <ProvenanceBadge tag="calculated" compact />
          </div>
          <div className="max-h-60 overflow-y-auto pr-1">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="pb-1.5">Date</th>
                  <th className="pb-1.5">Obligation</th>
                  <th className="pb-1.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {evaluation.upcomingObligations.slice(0, 7).map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-800/30">
                    <td className="py-1.5 font-mono-num text-[11px] text-mist">{tx.date}</td>
                    <td className="py-1.5 pr-2 text-slate-200 truncate max-w-[160px]" title={tx.title}>
                      {tx.title}
                    </td>
                    <td className="py-1.5 text-right font-mono-num text-rose-300">
                      -{formatMoney(tx.amountMinor, cur)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
