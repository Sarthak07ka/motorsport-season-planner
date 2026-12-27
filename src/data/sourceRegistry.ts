import type { SourceRegistryEntry } from '../engine/types';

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
      'Mid-market reference rates exclude commercial bank remittance spreads (typically 0.5%–2.5%) and cross-border card/wire fees.'
  }
];
