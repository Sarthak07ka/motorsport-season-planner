# TODO.md — Motorsport Season Planner

## Phase 1: Discovery & Setup
- [x] Verify workspace & GitHub repositories
- [x] Initialize Git repository and GitHub remote (`Sarthak07ka/motorsport-season-planner`)
- [x] Author `AGENTS.md`, `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `TODO.md`
- [ ] Scaffold Vite + React + TypeScript + Tailwind + Vitest + Playwright project

## Phase 2: Research & Domain Data
- [x] Conduct web research across F4, GT4, GT3, UK Club (MX-5/Caterham), Indian Motorsport (FMSCI/MRF/LGB4), crew day rates, freight, insurance, FX rates
- [ ] Finalize canonical Source Registry (`src/data/sourceRegistry.ts`) with URLs, dates, currencies, limitations
- [ ] Construct mathematically reconciled ₹41,300 midseason shortfall case study (`src/data/templates.ts`)
- [ ] Build multi-currency templates (INR, GBP, EUR, USD)

## Phase 3: Deterministic Financial Engine (`src/engine/`)
- [ ] `money.ts` — Integer minor units, formatting (Indian lakh/crore + standard Western), FX conversion
- [ ] `types.ts` — Strict domain types, provenance tags, validation result types
- [ ] `cashflow.ts` — Dated transaction expansion, daily/weekly/monthly/race-by-race aggregation, trough & reserve runway
- [ ] `ledger.ts` — Budget rollups, CapEx vs OpEx, Profitability vs Liquidity, Revenue certainty tiers
- [ ] `scenarios.ts` — Scenario overrides, A/B comparisons, Tornado one-at-a-time sensitivity analyzer
- [ ] `montecarlo.ts` — Seeded PRNG (Mulberry32) probabilistic cash-flow simulation (P10/P50/P90 + CVaR)
- [ ] `risk.ts` — 9 risk detectors + counterfactual model-calculated recommendations
- [ ] `decisions.ts` — Pre-commit operational decision simulator
- [ ] `validation.ts` — Input & edge-case guards (duplicates, missing assumptions, extremes, zero rev)

## Phase 4: Workspaces & Interactive UX
- [ ] App shell, responsive sidebar/drawer, scenario switcher, currency switcher, live assumption slider dock
- [ ] Build all 9 interconnected workspaces with formula tooltips and Recharts analytical visuals
- [ ] IndexedDB storage + JSON import/export

## Phase 5: Exports & Portfolio
- [ ] ExcelJS `.xlsx` exporter with editable Assumptions sheet and live Excel formulas
- [ ] jsPDF `.pdf` report generator & RFC-4180 `.csv` exporter
- [ ] `portfolio/` complete suite (overview, methodology, case study math, demo script, CV/LinkedIn blurbs, screenshots)

## Phase 6: QA, Multi-Agent Review & Deployment
- [ ] Comprehensive Vitest suite (Cycles 1–4)
- [ ] Playwright full E2E suite + desktop/mobile screenshot capture
- [ ] Independent review via Antigravity + OpenCode (Cycle 5) & fixes
- [ ] Regression suite (Cycle 6), GitHub Pages deployment, and live verification
