# Motorsport Season Planner

An institutional-grade, local-first financial planning, date-aware cash-flow intelligence, scenario simulation, and operational risk management platform built for racing teams and independent drivers.

## Live Application & Portfolio
- **Repository**: https://github.com/Sarthak07ka/motorsport-season-planner
- **Portfolio Documentation**: [`portfolio/`](./portfolio/README.md)
- **Primary Case Study**: [`portfolio/CASE_STUDY_41300_LIQUIDITY_CRISIS.md`](./portfolio/CASE_STUDY_41300_LIQUIDITY_CRISIS.md)

## Key Workspaces
1. **Executive Command Centre** — 14 formula-documented KPIs, live interactive telemetry sliders, cash trajectory vs. solvency/reserve floors, funding certainty stack, and category cost drivers.
2. **Championship & Calendar Planner** — Custom championships, reorder/skip/cancel rounds with non-refundable fee rules, A/B calendar comparisons, and 5 multi-currency templates (`INR`, `EUR`, `GBP`, `USD`).
3. **Season Budget Builder** — All 19 motorsport cost categories plus custom categories, `OpEx` vs. `CapEx` separation, `fixed`/`recurring`/`event_specific`/`variable` behaviors, and driver sliders.
4. **Revenue & Sponsorship Intelligence** — 7 funding source types, tranche schedules, confidence probability sliders, contractual restrictions, and certainty separation.
5. **Date-Aware Cash-Flow Intelligence** — Integer minor-unit (`paise`/`pence`/`cents`) ledger with Weekly, Monthly, and Race-by-Race aggregation, shortfall date detection, and reserve-adjusted liquidity.
6. **Scenario & Sensitivity Laboratory** — 13+ stress presets, One-at-a-Time Tornado sensitivity ranking, and seeded `Mulberry32` Monte Carlo simulations (`P10`/`P50`/`P90`, `CVaR 10%`).
7. **Financial Risk Engine** — 9 deterministic risk detectors paired with counterfactual model-calculated mitigation recommendations.
8. **Operational Decision Simulator** — Pre-commit comparison of adding/skipping races, hiring engineers, switching tyre suppliers, accelerating sponsor payments, and injecting contingency funds.
9. **Reporting & Export Centre** — Multi-sheet Excel (`.xlsx`) export with editable blue Assumption cells and live Excel formulas, multi-page institutional PDF report, RFC-4180 CSV export, and IndexedDB/JSON backup.

## Quick Start
```bash
npm install
npm run dev       # Local development server
npm test          # Vitest deterministic financial & export test suite
npm run build     # TypeScript + Vite production bundle
npm run test:e2e  # Playwright Desktop & Mobile verification
```

## Architecture & Provenance
See [`ARCHITECTURE.md`](./ARCHITECTURE.md) and [`portfolio/PROBLEM_AND_RESEARCH.md`](./portfolio/PROBLEM_AND_RESEARCH.md) for the complete public motorsport Source Registry and financial modelling methodology.
