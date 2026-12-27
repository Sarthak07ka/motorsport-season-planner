# CV & LinkedIn Project Descriptions

**Live Demo:** https://sarthak07ka.github.io/motorsport-season-planner/ · **Repo:** https://github.com/Sarthak07ka/motorsport-season-planner

## CV Project Entry (Business, Finance & Motorsport Strategy Focus)
**Motorsport Season Planner — Quantitative Financial, Liquidity & Robust Optimisation Platform** *(React, TypeScript, Recharts, Vitest, Playwright, ExcelJS)*
- Engineered an 11-workspace motorsport financial planning workstation backed by a pure integer minor-unit (`INR`/`GBP`/`EUR`/`USD`) ledger that separates **P&L profitability**, **CapEx vs. OpEx**, and **date-aware cash liquidity** (`32` passing Vitest tests + Desktop/Mobile Playwright verification).
- Authored reproducible multi-currency case studies proving mathematically how profitable seasons (including a **+₹1,31,700 surplus INR National campaign** hitting a **−₹41,300 mid-season cash deficit**, plus **Italian F4 2026** and **GTWC Europe Endurance GT3**) suffer intra-season cash cliffs before sponsor tranche settlement.
- Implemented **Iman-Conover (1982)** correlated Monte Carlo cash simulation (`CVaR95`, Wilson 95% CI, Spearman sensitivity, and **Gullwing 50% labour-capped insurance** with 35d reimbursement lag), **Bertsimas & Sim (2004)** exact branch-and-bound Robust MILP calendar optimisation (`Γ` uncertainty budget), **Rhoades (1993)** sponsor concentration HHI, and **live-formula Excel (`.xlsx`) & PDF** report exporters grounded in 16 primary regulatory/peer-reviewed sources (`SRC-01`–`SRC-16`).

---

## Short CV Bullet (2 Lines)
- Built **Motorsport Season Planner**, a TypeScript/React financial intelligence app with minor-unit multi-currency accounting, date-aware cash-flow engine, seeded Monte Carlo risk simulation, and live-formula Excel export.
- Modelled sponsorship timing risk across F4, GT4, GT3, UK Club, and Indian National benchmarks, demonstrating counterfactual liquidity mitigation of a reconciled −₹41,300 mid-season cash gap.

---

## LinkedIn Project Showcase Description
Most junior racing programs don't run out of money because the season isn't profitable on paper—they stall mid-season because front-loaded entry fees, chassis deposits, and tyre allocations collide with back-weighted corporate sponsorship tranches.

I built **Motorsport Season Planner**, an open, local-first financial planning and operational intelligence workstation tailored for racing teams and independent drivers.

**What it does under the hood:**
- **Pure Integer Minor-Unit Financial Engine**: Models `INR`, `GBP`, `EUR`, and `USD` with explicit FX exposure, `OpEx` vs. `CapEx` separation, and probability-tiered sponsorship certainty (never treating uncontracted pledges as guaranteed cash).
- **Date-Aware Cash-Flow Engine**: Aggregates Weekly, Monthly, and Race-by-Race cash balances, identifying the exact shortfall date, peak funding gap, financial runway, and reserve-adjusted capital required.
- **Scenario, Tornado & Monte Carlo Lab**: Instant stress testing across 13+ scenarios, one-at-a-time sensitivity ranking, and reproducible seeded Monte Carlo liquidity fan charts (`P10`/`P50`/`P90`, `CVaR`).
- **Operational Risk & Decision Simulator**: 9 deterministic risk detectors paired with counterfactual mitigation recommendations and pre-commit decision previews.
- **Formula-Driven Exports**: Generates `.xlsx` workbooks with editable assumption cells and live Excel formulas alongside multi-page PDF reports.

*Note: Built around a fully documented public source registry (FIA F4, SRO GT4, GT3, 750MC, FMSCI/MRF benchmarks) plus a reproducible synthetic ₹41,300 liquidity case study.*
