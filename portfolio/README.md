# Motorsport Season Planner — Portfolio Overview

## 1. Executive Summary
**Motorsport Season Planner** is a deterministic, local-first financial planning, date-aware cash-flow intelligence, scenario simulation, and operational risk platform designed for independent racing drivers and customer motorsport teams.

Unlike generic spreadsheet trackers or static budget templates, the platform models **timing mismatches between front-loaded racing obligations and tranche-based sponsorship disbursements**, distinguishes **season P&L profitability from intra-season cash liquidity**, runs **seeded Monte Carlo risk simulations**, and generates **formula-driven Excel workbooks and institutional PDF reports**.

## 2. Problem Statement
In junior single-seater, club, and GT customer motorsport, teams and independent drivers rarely fail because their full-season P&L looks unprofitable on paper. Instead, campaigns collapse mid-season due to **liquidity timing crunches**:
1. **Front-Loaded Outflows**: Series registrations, chassis lease deposits, track testing, insurance, and pre-round tyre/freight allocations fall due weeks or months before race day.
2. **Back-Weighted & Delayed Inflows**: Corporate sponsors typically disburse in 3–4 milestone tranches with net-30 to net-60 corporate accounts-payable cycles, while championship prize money settles after the season finale.
3. **Hidden Crash & FX Volatility**: An unbuffered shunt or unhedged EUR/USD parts/entry invoice can wipe out working capital instantly.

## 3. Core Capabilities Built
- **Executive Command Centre**: 14 formula-documented KPIs, live interactive telemetry sliders, cash trajectory vs. zero-solvency and reserve floors, and certainty-tiered funding stack.
- **Championship & Calendar Planner**: Add/remove/reorder race weekends and test sessions, skip rounds, model race cancellations with non-refundable fee rules, and compare calendars A vs. B across 5 multi-currency templates (`INR`, `EUR`, `GBP`, `USD`).
- **Season Budget Builder**: 19 standard motorsport expense categories plus custom categories, `OpEx` vs. `CapEx` separation, `fixed`/`recurring`/`event-specific`/`variable` cost behaviors, and cost-driver sliders.
- **Revenue & Sponsorship Intelligence**: 7 funding categories with tranche schedules, payment status tracking, contractual restrictions, and probability-weighted certainty tiers that prevent uncertain sponsor pledges from masquerading as guaranteed cash.
- **Date-Aware Cash-Flow Intelligence**: Minor-unit integer ledger tracking Weekly, Monthly, and Race-by-Race cash balances, trough detection, reserve-adjusted liquidity, and runway days.
- **Scenario & Sensitivity Laboratory**: 13+ instant stress presets, One-at-a-Time Tornado sensitivity ranking, and deterministic Mulberry32 Monte Carlo fan charts (`P10` / `P50` / `P90`, `CVaR 10%`).
- **Financial Risk Engine & Operational Decision Simulator**: 9 deterministic risk scanners (incl. Rhoades HHI counterparty concentration) paired with counterfactual mitigation playbooks and pre-commit operational decision previews.
- **Reporting & Export Centre**: Live multi-sheet Excel `.xlsx` workbooks (with editable Assumptions and live `=SUM`/`=MIN`/`=IF` formulas), institutional multi-page PDF dossiers, RFC-4180 CSVs, and IndexedDB/JSON scenario persistence.
- **Robust MILP Calendar Optimiser (`src/engine/optimizer.ts`)**: Exact Bertsimas & Sim (2004) branch-and-bound MILP with budgeted uncertainty `Γ` and shock-band protections across mandatory & tradeable rounds/tests.
- **Scientific Research & Regulatory Matrix (`11 / Research & Citations`)**: 10-series 2026 FIA/SRO/WSC regulatory benchmarks and 30-entry primary Source Registry (`SRC-01`–`SRC-16` plus 14 series benchmarks).

## 4. Directory Guide
- [../scientific-research/RESEARCH_REPORT.md](../scientific-research/RESEARCH_REPORT.md) — Scientific synthesis, methodology defense, and verified citations (`SRC-01`–`SRC-16`)
- [PROBLEM_AND_RESEARCH.md](./PROBLEM_AND_RESEARCH.md) — Research methodology & verified public motorsport Source Registry
- [FINANCIAL_MODELLING.md](./FINANCIAL_MODELLING.md) — Minor-unit integer math, accounting separation, and stochastic formulation
- [CASE_STUDY_41300_LIQUIDITY_CRISIS.md](./CASE_STUDY_41300_LIQUIDITY_CRISIS.md) — Complete mathematical reconciliation of the ₹41,300 mid-season shortfall case study
- [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md) — Transparent model boundaries & assumptions
- [DEMO_SCRIPT.md](./DEMO_SCRIPT.md) — 3-minute recruiter/interviewer walkthrough script
- [CV_AND_LINKEDIN.md](./CV_AND_LINKEDIN.md) — CV bullet points and LinkedIn project showcase copy
