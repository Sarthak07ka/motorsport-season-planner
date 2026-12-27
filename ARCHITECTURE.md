# ARCHITECTURE.md — Motorsport Season Planner

## System Overview
Motorsport Season Planner is structured as a layered, local-first client-side financial intelligence application with strict separation between deterministic accounting logic, persistence, export serialization, and React presentation.

```
+-------------------------------------------------------------------+
|                   React 19 + TypeScript + Tailwind UI             |
|  9 Interconnected Workspaces (Command Centre -> Reports & Export) |
|  Interactive Sliders • Recharts Visuals • Formula Inspector       |
+---------------------------------+---------------------------------+
                                  | Pure props & scenario actions
+---------------------------------v---------------------------------+
|                   Deterministic Financial Engine                  |
|                        (`src/engine/`)                            |
|  • Integer Minor-Unit Money & FX Math (`money.ts`)                |
|  • Date-Aware Daily/Weekly/Monthly/Event Cash-Flow (`cashflow.ts`)|
|  • P&L vs Liquidity vs CapEx/OpEx Classifier (`ledger.ts`)        |
|  • Scenario Delta & Sensitivity Lab (`scenarios.ts`)              |
|  • Seeded Monte Carlo Simulator (`montecarlo.ts`)                 |
|  • Risk Scanner & Counterfactual Recommendations (`risk.ts`)      |
|  • Operational Decision Pre-Commit Preview (`decisions.ts`)       |
+----------------+--------------------------------+-----------------+
                 |                                |
+----------------v----------------+  +------------v-----------------+
|   Local-First Persistence       |  |   Document & Workbook Export |
|      (`src/storage/`)           |  |        (`src/exports/`)      |
|  • IndexedDB Scenario Store     |  |  • ExcelJS (.xlsx w/ formulas|
|  • JSON Import / Export Schema  |  |  • jsPDF (.pdf dossier)      |
|  • Sample Templates & Registry  |  |  • RFC-4180 (.csv)           |
+---------------------------------+  +------------------------------+
```

## Financial Accounting Principles
1. **Minor-Unit Integer Arithmetic**: All monetary calculations run in integer minor units (`paise`, `pence`, `cents` = `1/100` of major unit) using `Math.round` only at explicit FX conversion or user-input boundaries. No floating-point drift in cash balances or totals.
2. **Profitability vs. Liquidity**:
   - **Operating P&L**: Recognized revenue (or risk-adjusted revenue) minus operating expenses (`OpEx`). CapEx (e.g., car purchase) impacts cash immediately/on payment dates, while depreciation/amortization or lease expense reflects season P&L usage.
   - **Liquidity (Cash Flow)**: Dated cash receipts vs dated cash payments (including CapEx, deposits, entries, travel, and taxes/fees) tracked chronologically from Opening Cash.
3. **Revenue Certainty Hierarchy**:
   - `received`: Cash already in bank (`100%` cash weight)
   - `contracted`: Signed binding agreements (`committed`, subject to payment date & optional delay stress)
   - `expected`: Probability-weighted expected cash (`amount * confidencePct / 100`)
   - `speculative`: Uncontracted targets excluded from minimum liquidity guarantee checks
4. **Calendar-Driven Outflows**: Budget items tagged `event_specific` dynamically spawn dated cash obligations anchored to each included calendar event (`event.date + paymentOffsetDays`), automatically updating cash timing when rounds are skipped, added, or reordered.

## Workspace Map
1. `command` — Executive Command Centre (KPI telemetry, cash-flow trajectory, live scenario sliders, top risks, obligations)
2. `calendar` — Championship & Calendar Planner (event builder, testing sessions, travel config, A/B calendar compare, sample templates)
3. `budget` — Season Budget Builder (all 19 standard categories + custom categories, CapEx/OpEx, fixed/recurring/event/variable, interactive driver sliders)
4. `revenue` — Revenue & Sponsorship Intelligence (7 funding types, multi-tranche schedules, probability sliders, restrictions, certainty stack)
5. `cashflow` — Cash-Flow Intelligence (Weekly/Monthly/Race-by-Race ledger, ₹41,300 midseason liquidity case study reconciliation, reserve-adjusted floor)
6. `scenarios` — Scenario & Sensitivity Laboratory (13+ scenario levers, instant comparison matrix, Tornado sensitivity chart, seeded Monte Carlo fan chart & limitations)
7. `risk` — Financial Risk Intelligence (9 automated risk detectors + counterfactual calculation-backed action cards)
8. `decisions` — Operational Decision Simulator (pre-commit impact preview for adding/skipping races, engineers, tyre switches, sponsor acceleration, transport)
9. `reports` — Reporting & Export Centre (live executive report preview, XLSX with formulas, PDF, CSV, JSON backup, Source Registry viewer)
