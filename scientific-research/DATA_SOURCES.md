# Primary Data Source Registry (SRC-01 through SRC-16)

All primary technical, financial, insurance, and mathematical methodology sources integrated into `src/data/sourceRegistry.ts` (`SRC-01`–`SRC-16` plus 14 series cost benchmarks `src_*`):

| ID | Category | Publisher | Date | Verified Quantitative Findings | Known Limitations |
|---|---|---|---|---|---|
| `SRC-01` | Regulatory PDF | FIA (2026 F1 Fin Regs Sec D Iss 08) | 2026-10-01 | $215M chassis cap (<=24 races), +$1.8M/race >24, $190M PU cap, CapEx folded into depreciation | Grid entry fee formula sits in Sporting Regulations |
| `SRC-02` | Regulatory PDF | FIA / ACI Sport (2026 FREC v5) | 2026-06-23 | Tatuus T-326, ATM163T-FR, €50k/car entry (€25k + €25k 15 Jan), Art. 24.2 42 new + 20 carry-over tyres | Team seat markups & private travel commercial |
| `SRC-03` | Regulatory PDF | FIA / FML (2026 FIA F3 V1) | 2025-12-10 | 10x3 cars, €60k/team entry (€20k/car), Art. 10.1 current-car private test ban, Art. 23.1 no spare car | Mecachrome lease & rebuild km intervals non-public |
| `SRC-04` | Regulatory PDF | FIA / FML (2026 FIA F2 V3) | 2026-06-24 | 13x2 cars, €60k/team entry (€30k/car), 5 dry + 3 wet sets/event, no tyre blankets, Art. 10.1 test ban | Older-car private testing (€40k–€50k/day) exempt |
| `SRC-05` | Regulatory PDF | FIA (2024 F4 2nd Gen v1.1) | 2023-11-07 | €60k chassis cap, €14k PU cap (€12,640 spare, €6k rebuild @ 10,000 km = €0.87/km), +10.4% indexed spares | Valid through Dec 2029; team seat markups commercial |
| `SRC-06` | Regulatory PDF | FIA / ACO (2026 WEC D21) | 2026-10-13 | D21 Art. 6.5.4 tyre counts (LMGT3 16 FP+4 HP+24/32/40), €10k withdrawal fine, €10M PLI included | Base season entry invoice not published |
| `SRC-07` | Regulatory PDF | FIA / WSC (TCR Tech Regs) | 2025-02-26 | €150,000 turnkey car price cap incl. ECU logging & sensors (Art. 3.6); min 59% front-axle weight | Regional tyre allocation limits vary by promoter |
| `SRC-08` | Statutory Filing | UK Companies House via BlackBook FY25 | 2026-11-13 | Mercedes £633.4M rev / £157.5M staff / £250M credit line; Aston Martin £336.6M debt; Williams +£29.6M OCF | Non-UK F1 entities rely on estimates |
| `SRC-09` | Policy Document | Gullwing Racing Insurance | 2025-01-01 | Excess per claim; eligible labour capped at 50% of parts claimed; brake discs 50%, rims 75%; 48h notice | Specific premiums/excess underwritten per driver/hull |
| `SRC-10` | Peer-Reviewed Paper | Rockafellar & Uryasev (2000 / 2002) | 2000/2002 | Coherent, convex CVaR_alpha (Expected Shortfall) linearisable in MILP; DOI: `10.21314/JOR.2000.038` | Requires sufficient tail draws for stable 95% CVaR |
| `SRC-11` | Peer-Reviewed Paper | Bertsimas & Sim (Operations Research) | 2004 | Cardinality-constrained budget of uncertainty Gamma (`10.1287/opre.1030.0065`) keeps MILP tractable | Bounded interval uncertainty model |
| `SRC-12` | Peer-Reviewed Paper | Iman & Conover (Comm. Stat.) | 1982 | Rank-correlation matrix via Cholesky + permutation preserving arbitrary marginals (`10.1080/03610918208812265`) | Symmetric rank correlation (non-tail copula) |
| `SRC-13` | Peer-Reviewed Paper | Artzner, Delbaen, Eber & Heath | 1999 | Establishes 4 coherent risk axioms violated by standard VaR (`10.1111/1467-9965.00068`) | Axiomatic foundation requiring calibrated loss model |
| `SRC-14` | Peer-Reviewed Paper | Richards & Laughlin (Fin. Mgmt.) | 1980 | Cash Conversion Cycle working-capital timing model (`10.2307/3665310`) adapted to event cash cliffs | Annual static CCC insufficient without daily ledger |
| `SRC-15` | Institutional Paper | Rhoades (Federal Reserve Bulletin) | 1993 | Herfindahl-Hirschman Index `HHI = sum(s_i^2)` on 0–10,000 scale (`HHI >= 2,500` concentrated) | Combines best with credit default weighting |
| `SRC-16` | Reference / Textbook | Klugman et al. (2019); Asmussen (2010) | 2010/2019 | Compound frequency-severity & finite-horizon ruin probability (`10.1142/7431`) | Private crash telemetry non-public; configurable |
