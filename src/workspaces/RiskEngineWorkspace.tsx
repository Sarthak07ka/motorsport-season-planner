import React from 'react';
import { ShieldAlert, CheckCircle2, Play, Sparkles } from 'lucide-react';
import type {
  CalculatedRecommendation,
  FinancialEvaluation,
  FinancialRiskItem,
  RiskSeverity,
  SeasonPlan
} from '../engine/types';
import { formatMoney } from '../engine/money';

const SEVERITY_BADGE: Record<RiskSeverity, string> = {
  critical: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  high: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  medium: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  low: 'border-slate-600/40 bg-slate-700/30 text-slate-300'
};

export interface RiskEngineWorkspaceProps {
  plan: SeasonPlan;
  evaluation: FinancialEvaluation;
  risks: FinancialRiskItem[];
  recommendations: CalculatedRecommendation[];
  onApplyRecommendation: (rec: CalculatedRecommendation) => void;
  onSimulateInDecisions: (rec: CalculatedRecommendation) => void;
}

export const RiskEngineWorkspace: React.FC<RiskEngineWorkspaceProps> = ({
  plan,
  evaluation,
  risks,
  recommendations,
  onApplyRecommendation,
  onSimulateInDecisions
}) => {
  const cur = plan.baseCurrency;

  const counts = {
    critical: risks.filter((r) => r.severity === 'critical').length,
    high: risks.filter((r) => r.severity === 'high').length,
    medium: risks.filter((r) => r.severity === 'medium').length,
    low: risks.filter((r) => r.severity === 'low').length
  };

  return (
    <div className="space-y-5">
      {/* Risk Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-[2px] border border-rose-500/35 bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Critical Alerts</div>
          <div className="mt-1 font-mono-num text-xl font-semibold text-signal">
            {counts.critical}
          </div>
        </div>
        <div className="rounded-[2px] border border-amber-500/35 bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">High Risks</div>
          <div className="mt-1 font-mono-num text-xl font-semibold text-amber-300">
            {counts.high}
          </div>
        </div>
        <div className="rounded-[2px] border border-sky-500/35 bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Medium Risks</div>
          <div className="mt-1 font-mono-num text-xl font-semibold text-sky-300">
            {counts.medium}
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Foreign FX Exposure</div>
          <div className="mt-1 font-mono-num text-xl font-semibold text-paper">
            {evaluation.foreignCurrencyExposurePct}%
          </div>
        </div>
        <div className="rounded-[2px] border border-line bg-ink-2 p-3">
          <div className="text-[11px] uppercase text-mist">Computed Mitigations</div>
          <div className="mt-1 font-mono-num text-xl font-semibold text-emerald-400">
            {recommendations.length}
          </div>
        </div>
      </div>

      {/* Deterministic Risk Register */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-sm font-semibold text-slate-100">
              Deterministic Financial &amp; Operational Risk Diagnostics
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            All alerts evaluated strictly from active model rules
          </span>
        </div>

        {risks.length === 0 ? (
          <div className="flex items-center gap-3 rounded border border-emerald-500/30 bg-emerald-950/20 p-4 text-xs text-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <div>
              <strong>Zero Active Financial Risks Detected.</strong> Liquidity floor, sponsor diversification, contingency reserves, and FX bounds all pass current thresholds.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {risks.map((risk) => (
              <div
                key={risk.id}
                className="rounded-[2px] border border-line bg-ink p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] text-slate-500">{risk.code}</span>
                    <h3 className="text-sm font-semibold text-slate-100">{risk.title}</h3>
                  </div>
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${SEVERITY_BADGE[risk.severity]}`}
                  >
                    {risk.severity}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{risk.description}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-line pt-2 text-[11px] font-mono-num">
                  <span className="text-slate-200">
                    Observed: <strong className="text-amber-300">{risk.metricValue}</strong>
                  </span>
                  <span className="text-slate-500">Threshold: {risk.thresholdValue}</span>
                  {risk.affectedDates && (
                    <span className="text-slate-400">Dates: {risk.affectedDates}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Model-Calculated Counterfactual Recommendations */}
      <section className="rounded-[2px] border border-line bg-ink-2 p-4">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <h2 className="font-display text-sm font-semibold text-slate-100">
            Calculation-Backed Mitigation Playbook
          </h2>
        </div>
        <p className="mb-3 text-xs text-slate-400">
          Each recommendation below runs a live counterfactual simulation against your active season ledger before displaying its impact.
        </p>

        {recommendations.length === 0 ? (
          <div className="rounded border border-line bg-ink p-4 text-xs text-slate-400">
            No corrective structural interventions required for the current model state.
          </div>
        ) : (
          <div className="space-y-3">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-line bg-ink p-3.5"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-100">{rec.title}</h3>
                    {rec.eliminatesShortfall && (
                      <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                        ELIMINATES SHORTFALL
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{rec.rationale}</p>
                  <p className="mt-1 font-mono-num text-xs text-amber-300">{rec.impactSummary}</p>
                  <div className="mt-2 flex flex-wrap gap-4 text-[11px] font-mono-num text-slate-400">
                    <span>
                      Min Cash Δ:{' '}
                      <strong className="text-emerald-400">
                        {formatMoney(rec.deltaMinCashMinor, cur, { showSign: true })}
                      </strong>
                    </span>
                    <span>
                      Season-End Δ:{' '}
                      <strong className="text-slate-200">
                        {formatMoney(rec.deltaSeasonEndCashMinor, cur, { showSign: true })}
                      </strong>
                    </span>
                    <span>
                      Operating Profit Δ:{' '}
                      <strong className="text-slate-200">
                        {formatMoney(rec.deltaOperatingProfitMinor, cur, { showSign: true })}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSimulateInDecisions(rec)}
                    className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-ink-2 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/50"
                  >
                    <Play className="h-3.5 w-3.5 text-amber-400" />
                    Preview in Decision Lab
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyRecommendation(rec)}
                    className="rounded-[2px] bg-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink hover:bg-paper-2"
                  >
                    Apply Fix to Scenario
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
