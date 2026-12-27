import type { ChampionshipBenchmark, SourceRegistryEntry } from '../engine/types';

export const SOURCE_REGISTRY: SourceRegistryEntry[] = [
  {
    id: 'src_godriveline_f4',
    title: 'How Much Does F4 Cost?',
    publisher: 'GoDriveLine',
    url: 'https://godriveline.co/blog/how-much-does-f4-cost',
    publicationDate: '2026-11-09',
    categories: ['FIA Formula 4', 'Regional F4', 'French F4', 'F4 CEZ'],
    currencies: ['EUR', 'GBP', 'USD'],
    keyFigures:
      'Entry fees ~€14,300–€17,300 (F4 CEZ) to ~€35,000/season (regional F4); French F4 arrive-and-drive ~€150,000–€180,000; tyre allocation ~€240–€280/tyre (~€1,000/set).',
    limitations:
      'Excludes VAT in quoted federation fee examples; team quotes vary sharply by competitiveness and private test day mileage.'
  },
  {
    id: 'src_evansgp_f4',
    title: 'Formula 4 Season Budget Guide',
    publisher: 'Evans GP',
    url: 'https://www.evansgp.com/guides/formula-4-season-budget/',
    publicationDate: '2026',
    categories: ['FIA Formula 4', 'British / European / Middle East F4'],
    currencies: ['EUR', 'GBP', 'USD'],
    keyFigures:
      'Documents billing separation between team chassis running fees, test days, tyre allocations, crash damage deposits (€10k–€30k), and driver travel/coaching exclusions.',
    limitations:
      'Team-published advisory guide; exact package pricing depends on chassis wear, calendar travel, and crash liability caps.'
  },
  {
    id: 'src_f4germany_planner',
    title: 'F4 Germany Budget Planner',
    publisher: 'F4 Germany / ADAC Regional Documentation',
    url: 'https://f4-germany.com/wp-content/uploads/F4-Germany-Budget-Planner.pdf',
    publicationDate: '2024',
    categories: ['Formula 4'],
    currencies: ['EUR'],
    keyFigures:
      'Test track fees ~€1,500–€2,500+/day; spec fuel under €4/L; brake pads ~€190/axle and discs ~€220 each; control tyres ~€1,000/set.',
    limitations:
      'Historical regional German series planner; inflation and currency movements affect current European season quotes.'
  },
  {
    id: 'src_gt4_euro_regs',
    title: 'GT4 European Series Sporting Regulations',
    publisher: 'SRO Motorsports Group',
    url: 'https://www.gt4europeanseries.com/images/2024%20-%20GT4%20European%20Series%20-%20Sporting%20Regulations%20-%20S02.pdf',
    publicationDate: '2024',
    categories: ['GT4 European Series'],
    currencies: ['EUR'],
    keyFigures:
      'Full-season championship registration ~€30,000 and per-round entry fees ~€5,400/event; tyre allocation controls per race weekend.',
    limitations:
      'Covers official SRO sporting/entry fees only; excludes team operational personnel, logistics, car purchase (€200k–€250k), and crash repairs.'
  },
  {
    id: 'src_apexinsights_gt3',
    title: 'GT3 Team Economics',
    publisher: 'Apex Insights Racing',
    url: 'https://www.apexinsights.racing/what-is-gt3/team-economics',
    publicationDate: '2025',
    categories: ['GT3 Customer Racing', 'GT World Challenge'],
    currencies: ['EUR', 'USD'],
    keyFigures:
      'International GT3 Endurance campaigns range €1.5M–€3.0M/car; season slick/wet tyres €80k–€150k; multi-person paddock engineering & mechanic travel overhead.',
    limitations:
      'Aggregated industry benchmark ranges across Pro-Am and Silver Cup entries rather than audited team financial statements.'
  },
  {
    id: 'src_dailysportscar_gt3',
    title: 'So You Want to Go GT3 Racing — Part 2',
    publisher: 'Dailysportscar',
    url: 'https://www.dailysportscar.com/2020/06/23/so-you-want-to-go-gt3-racing-part-2.html',
    publicationDate: '2020-06-23',
    categories: ['British GT (GT3)', 'National GT'],
    currencies: ['GBP', 'EUR'],
    keyFigures:
      'National-level GT3 seasons benchmarked at £400,000–£600,000 per car (~€450k–€700k).',
    limitations:
      'Published in 2020; subsequent parts, freight, and tyre inflation require upward adjustment for 2026 campaigns.'
  },
  {
    id: 'src_overdrive_india',
    title: 'How Much Money Does It Take to Go Racing in India?',
    publisher: 'Overdrive India',
    url: 'https://www.overdrive.in/news-cars-auto/features/how-much-money-does-it-takes-to-go-racing-india/',
    publicationDate: '2023',
    categories: ['JK Tyre National Racing Championship', 'Formula LGB 4', 'One-Make Touring'],
    currencies: ['INR'],
    keyFigures:
      'Formula LGB 4 full season arrive-and-drive ₹2L–₹6.5L; refundable crash/security deposits ₹50,000–₹1,00,000+; manufacturer touring cups ₹8.5L–₹12L+ plus ₹2.5L deposit.',
    limitations:
      'Indian national benchmarks vary across privateer teams (Rayo, Meco, Dark Don) and exclude personal travel/safety gear upgrades.'
  },
  {
    id: 'src_overdrive_mrf',
    title: 'MRF F1600 Entries in India Open',
    publisher: 'Overdrive India',
    url: 'https://www.overdrive.in/news-cars-auto/mrf-f1600-entries-in-india-open/',
    publicationDate: '2022',
    categories: ['MRF Formula 1600', 'Indian National Single-Seater'],
    currencies: ['INR'],
    keyFigures:
      'Per-round MRF F1600 arrive-and-drive baseline historically benchmarked around ₹2,00,000 per event weekend before testing and crash damage.',
    limitations:
      'Historical single-event quote; excludes full-season private testing, outstation air travel, and major chassis crash repairs.'
  },
  {
    id: 'src_evoindia_fmsci',
    title: 'FMSCI Reintroduces One-Event Licenses',
    publisher: 'evo India',
    url: 'https://www.evoindia.com/article/fmsci-reintroduces-one-event-licenses',
    publicationDate: '2021-06',
    categories: ['FMSCI Sanctioned Events', 'Indian Grassroots & National'],
    currencies: ['INR'],
    keyFigures:
      'Annual 4W National Competition License ~₹3,750 (incl. GST); One-Event grassroots license ₹250 (incl. GST).',
    limitations:
      'Federation permit tariffs are subject to annual FMSCI fee schedule revisions.'
  },
  {
    id: 'src_5club_750mc_mx5',
    title: 'Mazda MX-5 Club Racing Cost & Cup Regulations',
    publisher: '5Club Racing & 750 Motor Club',
    url: 'https://750mc.co.uk/formulae/mx-5-cup/',
    publicationDate: '2025',
    categories: ['750MC MX-5 Cup', 'BRSCC MX-5', 'UK Club Racing'],
    currencies: ['GBP'],
    keyFigures:
      'Series registration £275–£295; club membership ~£95; weekend entry £380–£515; control tyres ~£350/set of 4; privateer season ~£9,200–£11,400 excl. car (£6k–£10k).',
    limitations:
      'Assumes owner-maintained privateer transport; full arrive-and-drive team support raises season budget to £19,000+.'
  },
  {
    id: 'src_caterham_academy',
    title: 'Caterham Low-Cost Racing & Graduates Guide',
    publisher: 'Gala Performance & MyRacingPath',
    url: 'https://www.galaperformance.co.uk/get-into-motorsport/low-cost-racing-guide',
    publicationDate: '2025',
    categories: ['Caterham Academy', 'Caterham Graduates', 'UK Club'],
    currencies: ['GBP'],
    keyFigures:
      'Caterham Academy all-inclusive rookie package ~£44,995 (car, ARDS, licence, entries, track support); Graduates privateer running ~£9,500–£13,600/season; tyres ~£450/set.',
    limitations:
      'Package pricing excludes accident damage beyond minor consumables, travel, and personal accommodation.'
  },
  {
    id: 'src_gotothegrid_cashflow',
    title: 'How to Fund a Motorsport Season & Structure Sponsorship Cash Flow',
    publisher: 'GoToTheGrid',
    url: 'https://www.gotothegrid.com/en/blog/fund-motorsport-season-amateur-driver',
    publicationDate: '2025',
    categories: ['Cross-Series Driver Finance', 'Sponsorship Schedules'],
    currencies: ['EUR', 'GBP', 'USD'],
    keyFigures:
      'Front-loaded motorsport outflows require 30–40% mobilisation deposit (2–3 months pre-season), 30% opener tranche, 20–30% mid-season tranche, and optional 10% wrap.',
    limitations:
      'Qualitative and structural industry guidance; corporate accounts payable delays (60–90 days) create working capital strain.'
  },
  {
    id: 'src_motorsportengineer_rates',
    title: 'Motorsport Engineer & Crew Compensation Benchmarks',
    publisher: 'MotorsportEngineer.net',
    url: 'https://motorsportengineer.net/motorsport-engineer-salary',
    publicationDate: '2025',
    categories: ['Race Crew & Engineering', 'GT / Formula Operations'],
    currencies: ['USD', 'GBP', 'EUR'],
    keyFigures:
      'Freelance Race/Data Engineers $300–$600/day (regional) and $600–$1,200/day (GT3/Pro); Race Mechanics $200–$400/day (regional) and $400–$800/day (Pro), excluding travel/per diems.',
    limitations:
      'Contractor day rates exclude overtime, travel half-days, and podium performance bonuses.'
  },
  {
    id: 'src_mtfx_fx_rates',
    title: 'Reference Foreign Exchange Market Rates (INR/USD/GBP/EUR)',
    publisher: 'MTFX Group / Market Reference',
    url: 'https://www.mtfxgroup.com/tools/historical-currency-exchange-rates/usd-to-inr-rate/',
    publicationDate: '2026-12',
    categories: ['Macro FX Reference'],
    currencies: ['INR', 'USD', 'GBP', 'EUR'],
    keyFigures:
      'Late-December 2026 mid-market estimates: 1 USD ≈ ₹92.90, 1 GBP ≈ ₹118.85, 1 EUR ≈ ₹99.42.',
    limitations:
      'Mid-market reference rates exclude commercial bank remittance spreads (typically 0.5%–2.5%) and cross-border card/wire fees.',
    sourceType: 'Industry Benchmark'
  },
  {
    id: 'SRC-01',
    title: 'FIA 2026 F1 Financial Regulations — Section D (F1 Teams) Iss 08',
    publisher: 'FIA',
    url: 'https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_d_financial_-_f1_teams_-_iss_08_-_2026-10-01.pdf',
    publicationDate: '2026-10-01',
    categories: ['FIA Formula 1'],
    currencies: ['USD', 'GBP', 'EUR'],
    keyFigures:
      '$215M base chassis cap (<=24 races), +$1.8M/race above 24, $190M PU cap, CapEx folded into depreciation reporting.',
    limitations:
      'Grid entry fee formula sits in Sporting Regulations rather than Financial Section D.',
    sourceType: 'Regulatory PDF'
  },
  {
    id: 'SRC-02',
    title: '2026 FIA FREC Sporting Regulations v5 (Clean)',
    publisher: 'FIA / ACI Sport',
    url: 'https://www.fia.com/system/files/documents/2026_fia_frec_sporting_regulations_v5_clean.pdf',
    publicationDate: '2026-06-23',
    categories: ['Formula Regional European Championship (FREC)'],
    currencies: ['EUR'],
    keyFigures:
      'Tatuus T-326 chassis, ATM163T-FR (FRG2PU-01), €50,000/car entry (€25k at entry + €25k due 15 Jan), Art. 24.2 tyre table (42 new + 20 carry-over sets).',
    limitations:
      'Commercial team seat markups and logistics travel are negotiated outside sporting regulations.',
    sourceType: 'Regulatory PDF'
  },
  {
    id: 'SRC-03',
    title: '2026 FIA Formula 3 Sporting Regulations V1 & Budapest Bulletin 3',
    publisher: 'FIA / Formula Motorsport Ltd',
    url: 'https://api.fia.com/system/files/documents/2026_fia_f3_sporting_regulations_v1_10-12-2025.pdf',
    publicationDate: '2025-12-10',
    categories: ['FIA Formula 3'],
    currencies: ['EUR'],
    keyFigures:
      '10 teams × 3 cars (€60k/team entry = €20k/car), Art. 10.1 strict current-car private test ban, Art. 23.1 no spare cars, 4 dry + 2 wet sets/event.',
    limitations:
      'Mecachrome lease and rebuild mileage intervals sit inside confidential commercial appendices.',
    sourceType: 'Regulatory PDF'
  },
  {
    id: 'SRC-04',
    title: '2026 FIA Formula 2 Sporting Regulations V3',
    publisher: 'FIA / Formula Motorsport Ltd',
    url: 'https://www.fia.com/system/files/documents/2026_fia_f2_sporting_regulations_v3_24-06-2026.pdf',
    publicationDate: '2026-06-24',
    categories: ['FIA Formula 2'],
    currencies: ['EUR'],
    keyFigures:
      '13 teams × 2 cars (€60k/team entry), 5 dry (3 prime + 2 option) + 3 wet sets/event, no tyre blankets, Art. 10.1 current-car private test ban.',
    limitations:
      'Older-machinery private testing (€40k–€50k/day) falls outside current-car testing limits.',
    sourceType: 'Regulatory PDF'
  },
  {
    id: 'SRC-05',
    title: '2024 FIA F4 2nd Generation Homologation Regulations v1.1',
    publisher: 'FIA',
    url: 'https://api.fia.com/sites/default/files/2024_fia_f4_2nd_gen_homologation_v1.1_0.pdf',
    publicationDate: '2023-11-07',
    categories: ['FIA Formula 4', 'Italian F4'],
    currencies: ['EUR'],
    keyFigures:
      '€60,000 rolling chassis cap, €14,000 PU cap (€12,640 spare, €6,000 rebuild at 10,000 km = €0.87/km), Appendix 1 spare parts caps (survival cell €35,795 indexed).',
    limitations:
      'Homologation valid through Dec 2029; +10.4% indexation applied to 2024+ spares schedule.',
    sourceType: 'Regulatory PDF'
  },
  {
    id: 'SRC-06',
    title: '2026 FIA WEC Decision D21 — Sporting Clarifications',
    publisher: 'FIA / ACO',
    url: 'https://www.fia.com/sites/default/files/wec_2026_d21_all_sporting_clarifications_13102026.pdf',
    publicationDate: '2026-10-13',
    categories: ['FIA WEC (LMGT3 / Hypercar)'],
    currencies: ['EUR'],
    keyFigures:
      'D21 Art. 6.5.4 tyre caps (LMGT3 16 FP + 4 HP + 24/32/40), €10k unnotified withdrawal fine with zero refund, €10M public liability insurance included.',
    limitations:
      'Base full-season entry invoice is billed separately from clarification bulletins.',
    sourceType: 'Regulatory PDF'
  },
  {
    id: 'SRC-07',
    title: 'FIA TCR World Tour Technical Regulations (WSC Certified)',
    publisher: 'FIA / WSC Group',
    url: 'https://api.fia.com/sites/default/files/2025_fia_tcr_world_tour_-_technical_regulations_-_2025.02.26_approved_by_wmsc.pdf',
    publicationDate: '2025-02-26',
    categories: ['TCR Touring Cars', 'TCR Europe'],
    currencies: ['EUR'],
    keyFigures:
      '€150,000 turnkey car price cap incl. ECU logging & sensors (Art. 3.6); exotic materials banned (Art. 3.5); minimum 59% front-axle mass distribution.',
    limitations:
      'Regional series set independent tyre allocation caps per event.',
    sourceType: 'Regulatory PDF'
  },
  {
    id: 'SRC-08',
    title: "Breaking Down Every F1 Team's Financial Performance (FY2025)",
    publisher: 'Cian Brittle / BlackBook Motorsport (UK Companies House)',
    url: 'https://www.blackbookmotorsport.com/features/f1-team-financial-performance-mercedes-ferrari-red-bull-mclaren/',
    publicationDate: '2026-11-13',
    categories: ['FIA Formula 1', 'Statutory Accounts'],
    currencies: ['GBP', 'USD', 'EUR'],
    keyFigures:
      'UK FY2025 statutory filings: Mercedes £633.4M rev / £157.5M staff / £250M credit facility; Aston Martin £336.6M debt; Williams +£29.6M operating cash flow.',
    limitations:
      'Non-UK domiciled entities (Ferrari, Sauber, Haas US) rely on secondary estimates.',
    sourceType: 'Statutory Filing'
  },
  {
    id: 'SRC-09',
    title: 'On-Track Motorsport Insurance Policy General Conditions',
    publisher: 'Gullwing Racing Insurance',
    url: 'https://gullwing.com/docs/Conditions_en.pdf',
    publicationDate: '2025-01-01',
    categories: ['Cross-Category Insurance', 'GT / Single-Seater'],
    currencies: ['EUR', 'GBP', 'USD'],
    keyFigures:
      'Per-claim excess deductible; eligible labour capped at 50% of parts claimed; brake discs 50%, rims 75%; excludes mechanical/engine failure and sponsorship loss; 48h notice.',
    limitations:
      'Specific policy premiums and excess levels vary by driver tier and chassis value.',
    sourceType: 'Policy Document'
  },
  {
    id: 'SRC-10',
    title: 'Optimization of Conditional Value-at-Risk & General Loss Distributions',
    publisher: 'Rockafellar, R.T. & Uryasev, S.P. (J. Risk; J. Banking & Finance)',
    url: 'https://doi.org/10.21314/JOR.2000.038',
    publicationDate: '2000 / 2002',
    categories: ['Financial Methodology', 'Coherent Tail Risk'],
    currencies: ['EUR', 'GBP', 'USD', 'INR'],
    keyFigures:
      'Convex, coherent CVaR_alpha (Expected Shortfall) linearisable inside MILP and strictly dominating VaR for skewed crash losses (DOI: 10.1016/S0378-4266(02)00271-6).',
    limitations:
      'Requires N >= 1,000–2,000 Monte Carlo paths for stable 95% tail quantile estimation.',
    sourceType: 'Peer-Reviewed Paper'
  },
  {
    id: 'SRC-11',
    title: 'The Price of Robustness (Budgeted Uncertainty MILP)',
    publisher: 'Bertsimas, D. & Sim, M. (Operations Research, 52(1), 35–53)',
    url: 'https://doi.org/10.1287/opre.1030.0065',
    publicationDate: '2004',
    categories: ['Optimisation Methodology', 'Robust MILP'],
    currencies: ['EUR', 'GBP', 'USD', 'INR'],
    keyFigures:
      'Cardinality-constrained budget of uncertainty Gamma guarantees calendar feasibility against <= Gamma simultaneous cost shocks while keeping MILP structure tractable.',
    limitations:
      'Assumes bounded interval shocks rather than unbounded heavy-tailed cost jumps.',
    sourceType: 'Peer-Reviewed Paper'
  },
  {
    id: 'SRC-12',
    title: 'A Distribution-Free Approach to Inducing Rank Correlation Among Input Variables',
    publisher: 'Iman, R.L. & Conover, W.J. (Comm. Stat. – Sim. & Comp., 11(3))',
    url: 'https://doi.org/10.1080/03610918208812265',
    publicationDate: '1982',
    categories: ['Simulation Methodology', 'Rank Correlation'],
    currencies: ['EUR', 'GBP', 'USD', 'INR'],
    keyFigures:
      'Preserves arbitrary bounded/skewed marginal distributions while inducing exact Spearman rank correlation across crash, travel, sponsor delay and FX risk factors.',
    limitations:
      'Rank-based correlation does not isolate asymmetric extreme lower-tail copula spikes.',
    sourceType: 'Peer-Reviewed Paper'
  },
  {
    id: 'SRC-13',
    title: 'Coherent Measures of Risk',
    publisher: 'Artzner, P., Delbaen, F., Eber, J.-M. & Heath, D. (Math. Finance, 9(3))',
    url: 'https://doi.org/10.1111/1467-9965.00068',
    publicationDate: '1999',
    categories: ['Risk Axioms', 'Tail Liquidity'],
    currencies: ['EUR', 'GBP', 'USD', 'INR'],
    keyFigures:
      'Proves standard Value-at-Risk (VaR) violates subadditivity; establishes monotonicity, subadditivity, positive homogeneity and translation invariance satisfied by CVaR.',
    limitations:
      'Axiomatic mathematical standard; depends on accurate loss distribution calibration.',
    sourceType: 'Peer-Reviewed Paper'
  },
  {
    id: 'SRC-14',
    title: 'A Cash Conversion Cycle Approach to Liquidity Analysis',
    publisher: 'Richards, V.D. & Laughlin, E.J. (Financial Management, 9(1), 32–38)',
    url: 'https://doi.org/10.2307/3665310',
    publicationDate: '1980',
    categories: ['Working Capital Methodology'],
    currencies: ['EUR', 'GBP', 'USD', 'INR'],
    keyFigures:
      'Dynamic working-capital timing gap model explaining why accrual-profitable entities suffer mid-period cash insolvency when payables precede receivables.',
    limitations:
      'Requires event-indexed daily cash-flow resolution in motorsport rather than annual averages.',
    sourceType: 'Peer-Reviewed Paper'
  },
  {
    id: 'SRC-15',
    title: 'The Herfindahl-Hirschman Index',
    publisher: 'Rhoades, S.A. (Federal Reserve Bulletin, Mar 1993, pp. 188–189)',
    url: 'https://fraser.stlouisfed.org/files/docs/publications/FRB/pages/1990-1994/33101_1990-1994.pdf',
    publicationDate: '1993',
    categories: ['Sponsor Concentration', 'Credit Risk'],
    currencies: ['EUR', 'GBP', 'USD', 'INR'],
    keyFigures:
      'Concentration metric HHI = sum(s_i^2) on 0–10,000 scale; HHI >= 2,500 signals high funding concentration across counterparties.',
    limitations:
      'Measures share concentration only; pair with counterparty default probability.',
    sourceType: 'Peer-Reviewed Paper'
  },
  {
    id: 'SRC-16',
    title: 'Loss Models: From Data to Decisions (5th ed.) & Ruin Probabilities',
    publisher: 'Klugman, Panjer & Willmot (Wiley, 2019); Asmussen & Albrecher (2010)',
    url: 'https://doi.org/10.1142/7431',
    publicationDate: '2019 / 2010',
    categories: ['Actuarial Risk', 'Ruin Theory'],
    currencies: ['EUR', 'GBP', 'USD', 'INR'],
    keyFigures:
      'Compound Poisson frequency-severity claim aggregation and finite-horizon probability of ruin psi(B_0, T) for zero-inflated right-skewed track incident costs.',
    limitations:
      'Private crash cost logs are non-public; team severity inputs remain user-configurable.',
    sourceType: 'Peer-Reviewed Paper'
  }
];

export const CHAMPIONSHIP_BENCHMARKS: ChampionshipBenchmark[] = [
  {
    id: 'champ-f4-italy',
    name: 'Italian F4 Championship',
    organizer: 'ACI Sport / WSK Promotion (FIA)',
    category: 'Formula 4',
    currency: 'EUR',
    seasonBudgetRange: '€300,000 – €400,000+ (multi-series winter campaigns up to €800k)',
    entryFeeBenchmark: '€24,000 + 22% VAT (€29,280 gross; separate from team seat fee)',
    tyreAllocationRule: 'Pirelli control tyres; mandatory pre-order 10 days pre-event',
    testingRestriction: 'Official pre-season & mid-season tests; private tests unrestricted outside race week',
    insuranceStandard: 'Typical €8k–€15k claim excess; Gullwing 50% labour cap of parts',
    sourceIds: ['SRC-05', 'SRC-09', 'src_godriveline_f4']
  },
  {
    id: 'champ-f4-uk',
    name: 'Wera Tools F4 British Championship',
    organizer: 'Motorsport UK / BARC',
    category: 'Formula 4',
    currency: 'GBP',
    seasonBudgetRange: '£100,000 – £300,000',
    entryFeeBenchmark: '£25,400 + VAT benchmark (10 events × 3 races)',
    tyreAllocationRule: 'Pirelli PZERO control tyres across 10 triple-header weekends',
    testingRestriction: 'Official Friday test sessions included; MSUK circuit caps apply',
    insuranceStandard: '£5k–£12k excess or team crash escrow bond',
    sourceIds: ['SRC-05', 'src_evansgp_f4']
  },
  {
    id: 'champ-frec',
    name: 'Formula Regional European Championship (FREC)',
    organizer: 'FIA / ACI Sport',
    category: 'Formula Regional',
    currency: 'EUR',
    seasonBudgetRange: '€350,000 – €1,000,000+ (Tatuus T-326 + ATM163T-FR)',
    entryFeeBenchmark: '€50,000/car (€25,000 at entry + €25,000 due 15 January)',
    tyreAllocationRule: 'Art. 24.2: 3 new + 1 carry-over/event (42 new + 20 carry-over/season)',
    testingRestriction: '3 multi-day + 4 single-day collective tests; non-champ driver cap 20 sets',
    insuranceStandard: '€15k excess; €140k chassis cover (excluding engine/gearbox)',
    sourceIds: ['SRC-02', 'SRC-09']
  },
  {
    id: 'champ-f3',
    name: 'FIA Formula 3 Championship',
    organizer: 'FIA / Formula Motorsport Ltd',
    category: 'Formula 3',
    currency: 'EUR',
    seasonBudgetRange: '€1,000,000 – €2,000,000+',
    entryFeeBenchmark: '€60,000 per Competitor (3-car team = €20k/car); 10×3 = 30 cars max',
    tyreAllocationRule: 'Art. 24: 4 dry (1 carry-over) + 2 wet sets/event; 6–8 dry/test',
    testingRestriction: 'Art. 10.1: Strict ban on private testing with current Dallara F3 cars',
    insuranceStandard: '€1M top-5 prize pool (€600k Champion covers ~15% of F2 seat)',
    sourceIds: ['SRC-03']
  },
  {
    id: 'champ-f2',
    name: 'FIA Formula 2 Championship',
    organizer: 'FIA / Formula Motorsport Ltd',
    category: 'Formula 2',
    currency: 'EUR',
    seasonBudgetRange: '€2,000,000 – €3,500,000 (top seats >€4.0M excl. older-car TPC)',
    entryFeeBenchmark: '€60,000 per Competitor (2-car team = €30k/car); Art. 23.1 no spare car',
    tyreAllocationRule: 'Art. 24: 5 dry (3 prime + 2 option) + 3 wet sets/event; no tyre blankets',
    testingRestriction: 'Art. 10.1: Strict current-car test ban (older F2 testing €40k–€50k/day)',
    insuranceStandard: 'Commercial team seat guarantees & bank letters of credit standard',
    sourceIds: ['SRC-04']
  },
  {
    id: 'champ-f1',
    name: 'FIA Formula One World Championship',
    organizer: 'FIA',
    category: 'Formula 1',
    currency: 'USD',
    seasonBudgetRange: '$215M Chassis Cost Cap + $190M PU Cap (FY25 rev $259M–$926M)',
    entryFeeBenchmark: 'Est. $703,330 base + $7,030/pt ($8,438/pt Constructors Champion)',
    tyreAllocationRule: 'Pirelli F1 compound allocations governed per Grand Prix weekend',
    testingRestriction: 'Aerodynamic Testing Restrictions (ATR) sliding scale & TPC caps',
    insuranceStandard: 'Self-insured capital balance sheet + £250M+ credit facilities (SRC-08)',
    sourceIds: ['SRC-01', 'SRC-08']
  },
  {
    id: 'champ-gtwce',
    name: 'GT World Challenge Europe Endurance Cup',
    organizer: 'SRO Motorsports Group / FIA',
    category: 'GT3 Endurance',
    currency: 'EUR',
    seasonBudgetRange: '€1,500,000 – €3,000,000/car (Bronze Am seat €400k–€800k)',
    entryFeeBenchmark: 'SRO full-season Pro-Am entry + CrowdStrike Spa 24H premium round',
    tyreAllocationRule: 'Art. 123.1: 3 new Pirelli sets (S1–S3) Quali+Race; Spa 24H up to 24 sets',
    testingRestriction: 'Official Prologue + Spa 24H Test Days; SRO private test quotas',
    insuranceStandard: '€25k–€35k per-claim excess; €450k–€550k chassis insured value',
    sourceIds: ['SRC-09', 'src_apexinsights_gt3']
  },
  {
    id: 'champ-wec-lmgt3',
    name: 'FIA World Endurance Championship (LMGT3)',
    organizer: 'FIA / ACO',
    category: 'Endurance Racing',
    currency: 'EUR',
    seasonBudgetRange: '~€5,300,000/car illustrative full season (personnel €2.0M, parts €1.5M, freight €0.7M)',
    entryFeeBenchmark: 'Non-transferable full-season entry; €10k unnotified withdrawal fine; €10M PLI incl.',
    tyreAllocationRule: 'D21 Art. 6.5.4 (tyre count): 16 FP + 4 Hyperpole + 24 (6h) / 32 (8h) / 40 (10h)',
    testingRestriction: 'Official WEC Prologue & ACO manufacturer test allocations',
    insuranceStandard: 'Factory/customer GT3 hull policy + €10M organizer PLI base',
    sourceIds: ['SRC-06', 'SRC-09']
  },
  {
    id: 'champ-tcr-euro',
    name: 'TCR Europe Touring Car Series',
    organizer: 'WSC Group / FIA Certified',
    category: 'Touring Cars (TCR)',
    currency: 'EUR',
    seasonBudgetRange: '€135,000 – €327,000/driver (excl. €150k WSC-capped car purchase)',
    entryFeeBenchmark: 'Season/round entry + valid ASN Technical Passport',
    tyreAllocationRule: 'Control slicks; min 59% front-axle mass accelerates front-tyre wear',
    testingRestriction: 'Regional ASN & official promoter test days',
    insuranceStandard: '€7.5k–€10k excess; €130k–€150k hull cover',
    sourceIds: ['SRC-07', 'SRC-09']
  },
  {
    id: 'champ-karting',
    name: 'CIK-FIA Karting & Arrive and Drive',
    organizer: 'CIK-FIA',
    category: 'Competitive Karting',
    currency: 'EUR',
    seasonBudgetRange: 'Club Rotax €2k–€3k; Arrive & Drive €3,950/round; Intl OK/KZ €120k–$1M',
    entryFeeBenchmark: '2026 Continental Arrive & Drive all-inclusive lowered to €3,950/round',
    tyreAllocationRule: 'Option (Junior) & Option/Prime (Senior) homologated slick allocations',
    testingRestriction: 'Open club testing; official event paddock tyre/parc ferme allocations',
    insuranceStandard: 'Self-insured consumables (€250 top-end 25h; €425 bottom-end 50h)',
    sourceIds: ['SRC-16']
  }
];
