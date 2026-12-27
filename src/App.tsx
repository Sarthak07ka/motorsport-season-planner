import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Wallet,
  HandCoins,
  Activity,
  FlaskConical,
  ShieldAlert,
  GitCompareArrows,
  FileSpreadsheet,
  Cpu,
  BookOpen,
  Menu,
  X,
  Copy,
  Trash2,
  AlertTriangle,
  Database,
  Flag
} from 'lucide-react';
import type {
  CalculatedRecommendation,
  CurrencyCode,
  OperationalDecisionConfig,
  SeasonPlan
} from './engine/types';
import { ALL_SAMPLE_TEMPLATES, createPrimaryCaseStudyPlan } from './data/templates';
import { buildFxRatesForBase, convertMinorToBase, formatMoney } from './engine/money';
import { evaluateSeasonPlan } from './engine/ledger';
import { analyzeFinancialRisks } from './engine/risk';
import {
  deleteStoredPlan,
  getActivePlanId,
  loadStoredPlans,
  savePlan,
  setActivePlanId
} from './storage/indexedDb';
import { CommandCentre } from './workspaces/CommandCentre';
import { CalendarPlanner } from './workspaces/CalendarPlanner';
import { BudgetBuilder } from './workspaces/BudgetBuilder';
import { RevenueIntelligence } from './workspaces/RevenueIntelligence';
import { CashFlowIntelligence } from './workspaces/CashFlowIntelligence';
import { ScenarioLab } from './workspaces/ScenarioLab';
import { RiskEngineWorkspace } from './workspaces/RiskEngineWorkspace';
import { DecisionSimulator } from './workspaces/DecisionSimulator';
import { ReportsWorkspace } from './workspaces/ReportsWorkspace';
import { OptimisationWorkspace } from './workspaces/OptimisationWorkspace';
import { ResearchWorkspace } from './workspaces/ResearchWorkspace';

type WorkspaceTab =
  | 'command'
  | 'calendar'
  | 'budget'
  | 'revenue'
  | 'cashflow'
  | 'scenarios'
  | 'risk'
  | 'decisions'
  | 'reports'
  | 'optimiser'
  | 'research';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'command', label: 'Command Centre', shortLabel: 'Command', icon: LayoutDashboard },
  { id: 'calendar', label: 'Calendar & Ops', shortLabel: 'Calendar', icon: Calendar },
  { id: 'budget', label: 'Season Budget', shortLabel: 'Budget', icon: Wallet },
  { id: 'revenue', label: 'Revenue & Sponsors', shortLabel: 'Revenue', icon: HandCoins },
  { id: 'cashflow', label: 'Cash-Flow Engine', shortLabel: 'Cash Flow', icon: Activity },
  { id: 'scenarios', label: 'Scenario & Monte Carlo', shortLabel: 'Scenarios', icon: FlaskConical },
  { id: 'risk', label: 'Financial Risk Engine', shortLabel: 'Risk Engine', icon: ShieldAlert },
  { id: 'decisions', label: 'Decision Simulator', shortLabel: 'Decisions', icon: GitCompareArrows },
  { id: 'reports', label: 'Reports & Exports', shortLabel: 'Reports', icon: FileSpreadsheet },
  { id: 'optimiser', label: 'Robust MILP Optimiser', shortLabel: 'Optimiser', icon: Cpu },
  { id: 'research', label: 'Research & Citations', shortLabel: 'Research', icon: BookOpen }
];

export default function App() {
  const [plans, setPlans] = useState<SeasonPlan[]>(() => ALL_SAMPLE_TEMPLATES);
  const [activeId, setActiveId] = useState<string>(ALL_SAMPLE_TEMPLATES[0].id);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('command');
  const drawerRef = useRef<HTMLDialogElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const [storageReady, setStorageReady] = useState(false);
  const [showValidationPopover, setShowValidationPopover] = useState(false);
  const [decisionOverride, setDecisionOverride] =
    useState<Partial<OperationalDecisionConfig> | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSavePlanRef = useRef<SeasonPlan | null>(null);

  const flushPendingSave = () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (pendingSavePlanRef.current) {
      const toSave = pendingSavePlanRef.current;
      pendingSavePlanRef.current = null;
      void savePlan(toSave);
    }
  };

  useEffect(() => {
    const onUnload = () => flushPendingSave();
    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('pagehide', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('pagehide', onUnload);
      flushPendingSave();
    };
  }, []);

  const scheduleSave = (planToSave: SeasonPlan, immediate = false) => {
    pendingSavePlanRef.current = planToSave;
    if (immediate) {
      flushPendingSave();
      return;
    }
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      flushPendingSave();
    }, 80);
  };

  const selectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  // Hydrate from IndexedDB on initial load; seed templates if empty.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const stored = await loadStoredPlans();
        const storedActive = await getActivePlanId();
        if (!alive) return;
        if (stored.length > 0) {
          // Ensure built-in templates remain selectable if not present in stored set
          const merged = [...stored];
          for (const tpl of ALL_SAMPLE_TEMPLATES) {
            if (!merged.some((p) => p.id === tpl.id)) {
              merged.push(tpl);
            }
          }
          setPlans(merged);
          if (storedActive && merged.some((p) => p.id === storedActive)) {
            setActiveId(storedActive);
          }
        } else {
          for (const tpl of ALL_SAMPLE_TEMPLATES) {
            await savePlan(tpl);
          }
          await setActivePlanId(ALL_SAMPLE_TEMPLATES[0].id);
        }
      } finally {
        if (alive) setStorageReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activeId) ?? plans[0] ?? createPrimaryCaseStudyPlan(),
    [plans, activeId]
  );

  // Persist active plan edits automatically via functional updater
  const updateActivePlan = (updater: (prev: SeasonPlan) => SeasonPlan, immediate = true) => {
    setPlans((prev) =>
      prev.map((p) => {
        if (p.id !== activeId) return p;
        const next: SeasonPlan = {
          ...updater(p),
          updatedAt: new Date().toISOString()
        };
        scheduleSave(next, immediate);
        return next;
      })
    );
  };

  const handleSelectPlan = (id: string) => {
    setActiveId(id);
    setDecisionOverride(null);
    setShowValidationPopover(false);
    void setActivePlanId(id);
  };

  const handleDeleteCustomPlan = () => {
    const isBuiltIn = ALL_SAMPLE_TEMPLATES.some((t) => t.id === activePlan.id);
    if (isBuiltIn) return;
    const deletedId = activePlan.id;
    const remaining = plans.filter((p) => p.id !== deletedId);
    const fallbackId = remaining[0]?.id ?? ALL_SAMPLE_TEMPLATES[0].id;
    setPlans(remaining.length > 0 ? remaining : ALL_SAMPLE_TEMPLATES);
    setActiveId(fallbackId);
    setDecisionOverride(null);
    void deleteStoredPlan(deletedId);
    void setActivePlanId(fallbackId);
  };

  const handleDuplicatePlan = () => {
    const clone: SeasonPlan = {
      ...activePlan,
      id: `plan-${Date.now()}`,
      name: `${activePlan.name.split('(')[0].trim()} (Copy)`,
      isIllustrativeCaseStudy: false,
      templateBadge: 'CUSTOM USER PLAN',
      updatedAt: new Date().toISOString()
    };
    setPlans((prev) => [clone, ...prev]);
    setActiveId(clone.id);
    setDecisionOverride(null);
    void savePlan(clone);
    void setActivePlanId(clone.id);
  };

  const handleLoadTemplate = (templateId: string) => {
    const tpl = ALL_SAMPLE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setPlans((prev) => {
      const exists = prev.some((p) => p.id === tpl.id);
      return exists ? prev.map((p) => (p.id === tpl.id ? tpl : p)) : [tpl, ...prev];
    });
    setActiveId(tpl.id);
    setDecisionOverride(null);
    void savePlan(tpl);
    void setActivePlanId(tpl.id);
  };

  const handleSwitchBaseCurrency = (nextCur: CurrencyCode) => {
    updateActivePlan((prev) => {
      if (prev.baseCurrency === nextCur) return prev;
      const newFx = buildFxRatesForBase(nextCur);
      const convertBase = (amt: number) =>
        convertMinorToBase(amt, prev.baseCurrency, nextCur, newFx, 0);
      return {
        ...prev,
        baseCurrency: nextCur,
        fxRatesToBase: newFx,
        assumptions: {
          ...prev.assumptions,
          openingCashMinor: convertBase(prev.assumptions.openingCashMinor),
          contingencyReserveTargetMinor: convertBase(prev.assumptions.contingencyReserveTargetMinor),
          extraTestDayCostMinor: convertBase(prev.assumptions.extraTestDayCostMinor),
          accidentDamageReserveMinor: convertBase(prev.assumptions.accidentDamageReserveMinor),
          unexpectedMaintenanceMinor: convertBase(prev.assumptions.unexpectedMaintenanceMinor)
        },
        events: prev.events.map((evt) =>
          evt.extraOpsCostMinor !== undefined
            ? { ...evt, extraOpsCostMinor: convertBase(evt.extraOpsCostMinor) }
            : evt
        )
      };
    });
  };

  const evaluation = useMemo(() => evaluateSeasonPlan(activePlan), [activePlan]);
  const { risks, recommendations } = useMemo(
    () => analyzeFinancialRisks(activePlan, evaluation),
    [activePlan, evaluation]
  );

  const handleApplyRecommendation = (rec: CalculatedRecommendation) => {
    updateActivePlan((prev) => {
      let next = prev;
      if (rec.patchAssumptions) {
        next = {
          ...next,
          assumptions: { ...next.assumptions, ...rec.patchAssumptions }
        };
      }
      if (rec.patchEventToggleId) {
        next = {
          ...next,
          events: next.events.map((e) =>
            e.id === rec.patchEventToggleId ? { ...e, included: false } : e
          )
        };
      }
      return next;
    });
  };

  const handleSimulateInDecisions = (rec: CalculatedRecommendation) => {
    const override: Partial<OperationalDecisionConfig> = {};
    if (rec.patchAssumptions?.sponsorDelayDays !== undefined) {
      override.sponsorTimingShiftDays =
        rec.patchAssumptions.sponsorDelayDays - activePlan.assumptions.sponsorDelayDays;
    }
    if (rec.patchAssumptions?.openingCashMinor !== undefined) {
      override.contingencyInjectionMinor = Math.max(
        0,
        rec.patchAssumptions.openingCashMinor - activePlan.assumptions.openingCashMinor
      );
    }
    if (rec.patchEventToggleId) {
      override.skipEventId = rec.patchEventToggleId;
    }
    setDecisionOverride(override);
    selectTab('decisions');
  };

  const handleImportPlan = (imported: SeasonPlan) => {
    const uniqueImported: SeasonPlan = {
      ...imported,
      id: plans.some((p) => p.id === imported.id) ? `imported-${Date.now()}` : imported.id,
      updatedAt: new Date().toISOString()
    };
    setPlans((prev) => [uniqueImported, ...prev]);
    setActiveId(uniqueImported.id);
    void savePlan(uniqueImported);
    void setActivePlanId(uniqueImported.id);
  };

  const renderWorkspace = () => {
    switch (activeTab) {
      case 'command':
        return (
          <CommandCentre
            plan={activePlan}
            evaluation={evaluation}
            risks={risks}
            recommendations={recommendations}
            onUpdateAssumptions={(patch) =>
              updateActivePlan((p) => ({ ...p, assumptions: { ...p.assumptions, ...patch } }), false)
            }
            onResetAssumptions={() =>
              updateActivePlan((p) => {
                const tpl = ALL_SAMPLE_TEMPLATES.find((t) => t.id === p.id);
                return tpl
                  ? { ...p, assumptions: { ...tpl.assumptions } }
                  : {
                      ...p,
                      assumptions: {
                        ...p.assumptions,
                        tyreCostMultiplierPct: 100,
                        travelFreightMultiplierPct: 100,
                        fuelSparesMultiplierPct: 100,
                        crewRateMultiplierPct: 100,
                        sponsorDelayDays: 0,
                        primarySponsorSurvivalPct: 100,
                        prizeMoneyMultiplierPct: 100,
                        fxShockPct: 0,
                        extraTestDays: 0,
                        accidentDamageReserveMinor: 0,
                        unexpectedMaintenanceMinor: 0
                      }
                    };
              })
            }
            onNavigate={(tab) => selectTab(tab as WorkspaceTab)}
          />
        );
      case 'calendar':
        return (
          <CalendarPlanner
            plan={activePlan}
            evaluation={evaluation}
            onUpdatePlan={updateActivePlan}
            onLoadTemplate={handleLoadTemplate}
          />
        );
      case 'budget':
        return (
          <BudgetBuilder
            plan={activePlan}
            evaluation={evaluation}
            onUpdatePlan={updateActivePlan}
            onUpdateAssumptions={(patch) =>
              updateActivePlan((p) => ({ ...p, assumptions: { ...p.assumptions, ...patch } }), false)
            }
          />
        );
      case 'revenue':
        return (
          <RevenueIntelligence
            plan={activePlan}
            evaluation={evaluation}
            onUpdatePlan={updateActivePlan}
          />
        );
      case 'cashflow':
        return <CashFlowIntelligence plan={activePlan} evaluation={evaluation} />;
      case 'scenarios':
        return (
          <ScenarioLab
            plan={activePlan}
            evaluation={evaluation}
            onUpdateAssumptions={(patch) =>
              updateActivePlan((p) => ({ ...p, assumptions: { ...p.assumptions, ...patch } }), false)
            }
            onApplyPlan={(nextPlan) => updateActivePlan(() => nextPlan)}
          />
        );
      case 'risk':
        return (
          <RiskEngineWorkspace
            plan={activePlan}
            evaluation={evaluation}
            risks={risks}
            recommendations={recommendations}
            onApplyRecommendation={handleApplyRecommendation}
            onSimulateInDecisions={handleSimulateInDecisions}
          />
        );
      case 'decisions':
        return (
          <DecisionSimulator
            plan={activePlan}
            initialDecisionOverride={decisionOverride}
            onCommitDecision={(mod) => {
              updateActivePlan(() => mod);
              setDecisionOverride(null);
            }}
          />
        );
      case 'reports':
        return (
          <ReportsWorkspace
            plan={activePlan}
            evaluation={evaluation}
            risks={risks}
            recommendations={recommendations}
            onImportPlan={handleImportPlan}
          />
        );
      case 'optimiser':
        return (
          <OptimisationWorkspace
            plan={activePlan}
            onApplyPlan={(nextPlan) => updateActivePlan(() => nextPlan)}
          />
        );
      case 'research':
        return <ResearchWorkspace />;
    }
  };

  return (
    <div className="flex min-h-screen bg-ink text-paper">
      <a href="#workspace" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-paper focus:p-3 focus:text-ink">
        Skip to workspace
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-ink lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="border-b border-line px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[2px] bg-signal text-ink">
              <Flag className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-display text-sm font-bold tracking-tight text-paper">
                Motorsport Planner
              </h1>
              <p className="text-[10px] font-mono uppercase tracking-wider text-mist">
                Financial &amp; Liquidity OS
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-2.5" aria-label="Primary Workspaces">
          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => selectTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-medium ${
                  active
                    ? 'bg-paper text-ink border border-paper'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent'
                }`}
              >
                <span aria-hidden="true" className="shrink-0 font-mono text-mist">{String(index + 1).padStart(2, '0')} /</span>
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-line p-3 text-[11px] text-mist space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Database className="h-3 w-3 text-emerald-400" />
              {storageReady ? 'IndexedDB Synced' : 'Hydrating...'}
            </span>
            <span className="font-mono text-[10px] text-slate-500">{activePlan.baseCurrency}</span>
          </div>
          <div className="flex items-center justify-between font-mono-num">
            <span>Min Cash:</span>
            <span className={evaluation.minimumCashBalanceMinor < 0 ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>
              {formatMoney(evaluation.minimumCashBalanceMinor, activePlan.baseCurrency, { compact: true })}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <dialog ref={drawerRef} aria-labelledby="workspace-menu-title" className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-full overflow-y-auto border-r border-line bg-ink p-4 text-paper backdrop:bg-black/70">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="workspace-menu-title" className="display text-lg">Workspaces</h2>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => drawerRef.current?.close()}
            className="grid size-11 place-items-center rounded-[2px] text-mist hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav aria-label="Mobile workspaces" className="space-y-1">
          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  selectTab(item.id);
                  drawerRef.current?.close();
                  workspaceRef.current?.focus();
                }}
                className={`flex min-h-11 w-full items-center gap-2.5 rounded-[2px] px-3 py-2 text-left text-xs font-medium ${
                  active ? 'bg-paper text-ink' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span aria-hidden="true" className="font-mono text-mist">{String(index + 1).padStart(2, '0')} /</span>
                <Icon aria-hidden="true" className="size-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </dialog>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Control Bar */}
        <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-ink px-4 lg:hidden">
          <button
            type="button"
            onClick={() => drawerRef.current?.showModal()}
            aria-label="Open navigation menu"
            aria-haspopup="dialog"
            className="grid size-11 shrink-0 place-items-center"
          >
            <Menu aria-hidden="true" className="size-5" />
          </button>
          <span className="display truncate text-base">
            {NAV_ITEMS.find((item) => item.id === activeTab)?.label}
          </span>
        </div>
        <header className="lg:sticky top-0 z-30 border-b border-line bg-ink/95 px-4 py-2.5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="min-w-0">
                <div className="hidden font-mono text-[10px] uppercase tracking-wider text-mist lg:block">
                  {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Active scenario plan"
                    data-testid="plan-selector"
                    value={activePlan.id}
                    onChange={(e) => handleSelectPlan(e.target.value)}
                    className="min-w-0 max-w-sm flex-1 truncate rounded-[2px] border border-slate-700 bg-ink-2 px-2 py-1 text-xs font-semibold text-paper focus:border-amber-500 focus-visible:outline-paper"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleDuplicatePlan}
                    title="Duplicate active scenario"
                    aria-label="Duplicate active scenario"
                    className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-[2px] border border-slate-700 bg-ink-2 px-2 py-1 text-[11px] text-slate-300 hover:border-amber-500/50"
                  >
                    <Copy className="h-3 w-3" />
                    <span className="hidden sm:inline">Duplicate</span>
                  </button>
                  {!ALL_SAMPLE_TEMPLATES.some((t) => t.id === activePlan.id) && (
                    <button
                      type="button"
                      onClick={handleDeleteCustomPlan}
                      title="Delete custom scenario"
                      aria-label="Delete custom scenario"
                      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-[2px] border border-rose-500/30 bg-ink-2 px-2 py-1 text-[11px] text-rose-300 hover:border-rose-500"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="relative flex flex-wrap items-center gap-2">
              {evaluation.validationIssues.length > 0 && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowValidationPopover((v) => !v)}
                    aria-expanded={showValidationPopover}
                    className="inline-flex items-center gap-1 rounded-[2px] border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300 hover:bg-amber-500/20"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    {evaluation.validationIssues.length} Warning(s)
                  </button>
                  {showValidationPopover && (
                    <div
                      role="region"
                      aria-label="Validation warnings"
                      className="absolute right-0 top-full z-40 mt-1 w-80 rounded-[2px] border border-line bg-ink-2 p-3 text-xs shadow-xl"
                    >
                      <div className="mb-1.5 flex items-center justify-between font-semibold text-amber-300">
                        <span>Validation Diagnostics</span>
                        <button
                          type="button"
                          onClick={() => setShowValidationPopover(false)}
                          className="text-mist hover:text-paper"
                        >
                          Close
                        </button>
                      </div>
                      <ul className="space-y-1.5 text-[11px] text-slate-300">
                        {evaluation.validationIssues.map((issue) => (
                          <li key={issue.id} className="border-t border-line pt-1">
                            <span className="font-mono uppercase text-amber-300">[{issue.severity}]</span>{' '}
                            {issue.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-1 rounded-[2px] border border-slate-700 bg-ink-2 px-2 py-1 text-xs">
                <span className="text-[10px] uppercase text-mist">Reporting:</span>
                <select
                  aria-label="Base reporting currency"
                  value={activePlan.baseCurrency}
                  onChange={(e) => handleSwitchBaseCurrency(e.target.value as CurrencyCode)}
                  className="bg-transparent font-mono text-xs font-semibold text-amber-300 focus-visible:outline-paper"
                >
                  <option value="INR" className="bg-slate-900">INR ₹</option>
                  <option value="GBP" className="bg-slate-900">GBP £</option>
                  <option value="EUR" className="bg-slate-900">EUR €</option>
                  <option value="USD" className="bg-slate-900">USD $</option>
                </select>
              </div>
            </div>
          </div>
        </header>

        {/* Active Workspace Body */}
        <main id="workspace" ref={workspaceRef} tabIndex={-1} className="scroll-mt-12 flex-1 p-4 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto">
          {renderWorkspace()}
        </main>
      </div>
    </div>
  );
}
