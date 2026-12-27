# Problem Statement, Research Methodology & Source Registry

## Research Methodology
All cost structures, federation permit fees, tyre unit pricing, freelance crew day rates, sponsorship tranche conventions, and reference foreign exchange rates in Motorsport Season Planner are grounded in credible public motorsport documentation rather than fabricated team P&Ls.

### Data Provenance Classification
Every figure displayed in the platform carries an explicit provenance tag:
1. **`SOURCED`**: Directly referenced from public motorsport guides, sporting regulations, or industry publications (linked in the Source Registry below).
2. **`ILLUSTRATIVE`**: Synthetic educational benchmarks calibrated to public series ranges (e.g., the ₹41,300 mid-season liquidity shortfall case study). Explicitly flagged as synthetic data.
3. **`USER ENTERED`**: Direct inputs or slider modifications supplied by the operator.
4. **`CALCULATED`**: Deterministic outputs derived by the pure TypeScript financial engine.

## Public Source Registry
| ID | Source / Publisher | Date | Categories | Currencies | Key Verified Figures | Limitations |
|---|---|---|---|---|---|---|
| `src_godriveline_f4` | [GoDriveLine — How Much Does F4 Cost?](https://godriveline.co/blog/how-much-does-f4-cost) | 2026-11-09 | FIA F4, F4 CEZ, French F4 | EUR, GBP, USD | Entry fees ~€14.3k–€17.3k (CEZ) to €35k/yr; French F4 ~€150k–€180k; tyres ~€1,000/set | Excludes VAT; private testing mileage varies widely |
| `src_evansgp_f4` | [Evans GP — F4 Season Budget Guide](https://www.evansgp.com/guides/formula-4-season-budget/) | 2026 | FIA Formula 4 | EUR, GBP, USD | Separates chassis running fees, test days, tyre limits, crash deposits (€10k–€30k), driver travel | Advisory guide; actual team quotes depend on chassis age |
| `src_f4germany_planner` | [F4 Germany Budget Planner](https://f4-germany.com/wp-content/uploads/F4-Germany-Budget-Planner.pdf) | 2024 | Formula 4 | EUR | Track test fees ~€1,500–€2,500+/day; spec fuel <€4/L; brake pads ~€190/axle; tyres ~€1,000/set | Historical baseline requiring inflation adjustment |
| `src_gt4_euro_regs` | [SRO GT4 European Series Regulations](https://www.gt4europeanseries.com/images/2024%20-%20GT4%20European%20Series%20-%20Sporting%20Regulations%20-%20S02.pdf) | 2024 | GT4 European Series | EUR | Full-season entry ~€30,000 + €5,400/round; mandated tyre allocation rules | Covers official SRO fees only; excludes car (€200k–€250k) and crew |
| `src_apexinsights_gt3` | [Apex Insights — GT3 Team Economics](https://www.apexinsights.racing/what-is-gt3/team-economics) | 2025 | GT3 Customer Racing | EUR, USD | International GT3 Endurance €1.5M–€3.0M/car; tyres €80k–€150k/yr; multi-person paddock crew | Aggregated industry ranges rather than audited filings |
| `src_dailysportscar_gt3` | [Dailysportscar — So You Want to Go GT3 Racing](https://www.dailysportscar.com/2020/06/23/so-you-want-to-go-gt3-racing-part-2.html) | 2020-06-23 | British GT (GT3) | GBP, EUR | National GT3 campaign £400k–£600k/car | Published 2020; inflation increases 2026 running costs |
| `src_overdrive_india` | [Overdrive India — Cost of Racing in India](https://www.overdrive.in/news-cars-auto/features/how-much-money-does-it-takes-to-go-racing-india/) | 2023 | JKNRC / Formula LGB 4 | INR | Formula LGB 4 arrive-and-drive ₹2L–₹6.5L; damage deposits ₹50k–₹1L+; touring cups ₹8.5L–₹12L+ | Excludes outstation travel and personal safety gear upgrades |
| `src_overdrive_mrf` | [Overdrive India — MRF F1600 Entries](https://www.overdrive.in/news-cars-auto/mrf-f1600-entries-in-india-open/) | 2022 | MRF Formula 1600 | INR | MRF F1600 benchmark ~₹2,00,000 per round arrive-and-drive | Historical round quote excluding private tests and crash repairs |
| `src_evoindia_fmsci` | [evo India — FMSCI License Tariffs](https://www.evoindia.com/article/fmsci-reintroduces-one-event-licenses) | 2021-06 | FMSCI National / Grassroots | INR | Annual 4W National License ~₹3,750 incl. GST; One-Event license ₹250 | Subject to annual FMSCI fee schedule revisions |
| `src_5club_750mc_mx5` | [750MC & 5Club MX-5 Cup Costs](https://750mc.co.uk/formulae/mx-5-cup/) | 2025 | UK Club Tin-Top | GBP | Reg £275–£295; club £95; entry £380–£515/wknd; tyres £350/set; privateer season £9.2k–£11.4k | Assumes owner-maintained logistics; arrive-and-drive ~£19k+ |
| `src_caterham_academy` | [Gala Performance — Low-Cost Racing Guide](https://www.galaperformance.co.uk/get-into-motorsport/low-cost-racing-guide) | 2025 | Caterham Academy & Graduates | GBP | Caterham Academy all-in £44,995; Graduates privateer £9.5k–£13.6k/yr; tyres ~£450/set | Excludes major crash damage, hotels, and personal travel |
| `src_gotothegrid_cashflow` | [GoToTheGrid — Funding & Cash Flow](https://www.gotothegrid.com/en/blog/fund-motorsport-season-amateur-driver) | 2025 | Sponsorship Cash Flow | EUR, GBP, USD | 30–40% mobilisation deposit (2–3 months pre-season), 30% opener, 20–30% mid-season, 10% wrap | Structural industry guide; corporate net-60/90 AP cycles vary |
| `src_motorsportengineer_rates` | [MotorsportEngineer.net — Crew Compensation](https://motorsportengineer.net/motorsport-engineer-salary) | 2025 | Freelance Race Crew | USD, GBP, EUR | Engineers $300–$600/day (regional) / $600–$1,200/day (Pro GT); Mechanics $200–$400 / $400–$800 | Excludes travel half-days, overtime, and podium bonuses |
| `src_mtfx_fx_rates` | [MTFX Reference FX Market Rates](https://www.mtfxgroup.com/tools/historical-currency-exchange-rates/usd-to-inr-rate/) | 2026-12 | Macro FX | INR, USD, GBP, EUR | Late Dec 2026 reference rates: 1 USD ≈ ₹92.90, 1 GBP ≈ ₹118.85, 1 EUR ≈ ₹99.42 | Mid-market reference excluding bank wire spreads (0.5%–2.5%) |
