# Scientific Research Synthesis — Motorsport Financial Planning & Robust Liquidity Intelligence

**Date:** December 2026  
**Repository:** [Sarthak07ka/motorsport-season-planner](https://github.com/Sarthak07ka/motorsport-season-planner)

## 1. Executive Summary

Motorsport operating teams and driver programs exhibit a sharp temporal mismatch between **front-loaded contractual cash commitments** (championship registration, pre-season test mileage, chassis/power-unit deposits, 10-to-14-day pre-event tyre allocations) and **tranched corporate sponsor or prize inflows**. Consequently, a program with a healthy full-season operating surplus and positive closing balance can still hit severe midseason cash insolvency.

This research synthesis documents the 16 primary regulatory, statutory, insurance policy, and peer-reviewed sources (`SRC-01`–`SRC-16`) plus 14 series cost benchmarks (`src_*`) integrated into the **Motorsport Season Planner** engine.

## 2. Why Legacy Corporate Ratios Fail in Private Motorsport

- **Altman Z-Score & Ohlson O-Score Rejected:** Require publicly traded equity capitalization (`X_4`), heavy fixed tangible asset bases, and historical retained earnings. Independent racing operations use leased/hire-purchase chassis, project SPVs, and single-season sponsorship contracts.
- **Baumol Deterministic EOQ Rejected:** Assumes smooth daily expenditure. Motorsport payments arrive in lumpy spikes aligned to scrutineering dates, freight charters, and crash invoices.
- **Our Replacement Framework:** Event-indexed daily cash-flow timing (`cashflow.ts`, `ledger.ts`), coherent tail liquidity `CVaR95` + Wilson 95% CI (`montecarlo.ts`), Iman-Conover correlated draws (`montecarlo.ts`), Rhoades Herfindahl-Hirschman Index `HHI` (`ledger.ts`, `risk.ts`), and Bertsimas-Sim (2004) exact Robust MILP calendar selection (`optimizer.ts`).

## 3. Verified Regulatory Cost & Timing Benchmarks (10 Series)

Cross-verified across FIA 2026 F1 Section D (`SRC-01`), FREC v5 (`SRC-02`), F3 V1 (`SRC-03`), F2 V3 (`SRC-04`), F4 Gen2 v1.1 (`SRC-05`), WEC D21 (`SRC-06`), TCR Tech Regs (`SRC-07`), and UK Companies House FY2025 filings (`SRC-08`):

1. **Formula 4 (Italian / British):** €60k chassis cap + €14k PU cap (`SRC-05`); €24k + 22% VAT ACI Sport entry due pre-season; mandatory Pirelli tyre orders 10 days before every event.
2. **Formula Regional (FREC):** €50,000/car entry (`€25k + €25k due 15 Jan`, `SRC-02`), 42 new + 20 carry-over tyres/season (Art. 24.2).
3. **FIA F3 / F2:** €60,000/team entry, strict current-car private test ban (Art. 10.1), Art. 23.1 spare-car ban (`SRC-03`, `SRC-04`).
4. **GT3 Endurance (GTWCE) & WEC LMGT3:** SRO Art. 123.1 allocation rules, CrowdStrike Spa 24H operational surge, Gullwing track insurance (`SRC-09`: 50% labour cap of parts, claim excess deductibles, and post-event reimbursement lags).
5. **TCR Europe:** WSC €150,000 turnkey car cap incl. ECU logging (Art. 3.6, `SRC-07`) and 59% minimum front-axle mass distribution driving front-tyre wear.

## 4. Reproducible Illustrative & Regulatory Case Studies Included

All case studies are transparently tagged (`ILLUSTRATIVE CASE STUDY` vs. `SOURCED BENCHMARK TEMPLATE`) and executed deterministically inside the TypeScript financial engine:

- **Primary Illustrative Case Study (`case-study-inr-41300`):** National Formula 1600 INR campaign showing **+₹1,31,700 operating profit** and **+₹2,21,700 closing cash**, yet suffering an exact **-₹41,300 trough on 18 June 2026** due to sponsor tranche timing (`20 July`).
- **Italian F4 2026 (`template-italian-f4-2026`):** Calibrated to FIA F4 Gen2 v1.1 & ACI Sport rules showing profitable accrual economics colliding with Q1/Q2 seat lease and entry outflows.
- **GTWC Europe Endurance GT3 2026 (`template-gtwc-endurance-2026`):** Multi-currency EUR/GBP/USD Pro-Am campaign modelling Spa 24H cost concentration and GBP payroll / USD sponsor FX sensitivity.

## 5. Implementation Scope & Known Limitations

- Private team seat markups, confidential hospitality rebates, and undocumented crash telemetry vary widely across paddocks and remain user-editable assumptions.
- Engine calculations run 100% locally in pure TypeScript (`src/engine/`) verified by Vitest unit/property suites and Playwright end-to-end verification in Chromium.
