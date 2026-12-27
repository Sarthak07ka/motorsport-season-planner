import type { SeasonPlan } from '../engine/types';
import { buildFxRatesForBase, toMinor } from '../engine/money';

/**
 * Primary Illustrative Case Study:
 * Demonstrates how an independent racing program achieves a positive Season Operating Profit (+₹1,31,700)
 * and positive Season-End Cash Balance (+₹2,21,700), yet hits an exact -₹41,300 midseason liquidity
 * shortfall on 2026-06-18 because Horizon Mobility Sponsor Tranche 2 (₹3,20,000) arrives on 2026-07-20.
 *
 * Clearly labelled as synthetic/illustrative educational data — NOT real historical team financials.
 */
export function createPrimaryCaseStudyPlan(): SeasonPlan {
  return {
    id: 'case-study-inr-41300',
    name: 'Apex Meridian — National Formula Campaign (₹41,300 Liquidity Gap Case Study)',
    description:
      'Illustrative 6-round Indian single-seater campaign calibrated to Indian National (FMSCI/MRF/LGB4) cost benchmarks. Demonstrates a +₹1,31,700 profitable season that suffers a -₹41,300 cash crisis on 18 June 2026 before Sponsor Tranche 2 lands on 20 July.',
    championshipName: 'National Formula 1600 Cup (Illustrative)',
    categoryTier: 'National Single-Seater (Arrive & Drive + Independent Ops)',
    seasonYear: 2026,
    baseCurrency: 'INR',
    fxRatesToBase: buildFxRatesForBase('INR'),
    fxLastUpdated: '2026-12-28',
    isIllustrativeCaseStudy: true,
    templateBadge: 'ILLUSTRATIVE CASE STUDY',
    customCategories: [],
    updatedAt: '2026-12-28T00:00:00.000Z',
    assumptions: {
      openingCashMinor: toMinor(120_000),
      asOfDate: '2026-01-10',
      contingencyReserveTargetMinor: toMinor(50_000),
      tyreCostMultiplierPct: 100,
      travelFreightMultiplierPct: 100,
      fuelSparesMultiplierPct: 100,
      crewRateMultiplierPct: 100,
      sponsorDelayDays: 0,
      primarySponsorSurvivalPct: 100,
      prizeMoneyMultiplierPct: 100,
      fxShockPct: 0,
      extraTestDays: 0,
      extraTestDayCostMinor: toMinor(25_000),
      accidentDamageReserveMinor: 0,
      unexpectedMaintenanceMinor: 0,
      cashRecognitionMode: 'risk_adjusted'
    },
    events: [
      {
        id: 'evt-test-1',
        roundNumber: 0,
        name: 'Pre-Season Shakedown & Official Test',
        circuit: 'Kari Motor Speedway',
        country: 'India (Coimbatore)',
        eventType: 'official_test',
        startDate: '2026-02-22',
        endDate: '2026-02-23',
        included: true,
        cancelled: false,
        travelTier: 'domestic',
        distanceKm: 480,
        crewCount: 4,
        nights: 2,
        provenance: 'illustrative'
      },
      {
        id: 'evt-r1',
        roundNumber: 1,
        name: 'Round 1 — Chennai Season Opener',
        circuit: 'Madras International Circuit',
        country: 'India (Chennai)',
        eventType: 'race_weekend',
        startDate: '2026-03-14',
        endDate: '2026-03-15',
        included: true,
        cancelled: false,
        travelTier: 'domestic',
        distanceKm: 350,
        crewCount: 5,
        nights: 3,
        provenance: 'illustrative'
      },
      {
        id: 'evt-r2',
        roundNumber: 2,
        name: 'Round 2 — Coimbatore Sprint Doubleheader',
        circuit: 'Kari Motor Speedway',
        country: 'India (Coimbatore)',
        eventType: 'race_weekend',
        startDate: '2026-04-25',
        endDate: '2026-04-26',
        included: true,
        cancelled: false,
        travelTier: 'domestic',
        distanceKm: 480,
        crewCount: 5,
        nights: 3,
        provenance: 'illustrative'
      },
      {
        id: 'evt-r3',
        roundNumber: 3,
        name: 'Round 3 — Buddh North Swing',
        circuit: 'Buddh International Circuit',
        country: 'India (Greater Noida)',
        eventType: 'race_weekend',
        startDate: '2026-06-18',
        endDate: '2026-06-20',
        included: true,
        cancelled: false,
        travelTier: 'domestic',
        distanceKm: 1850,
        crewCount: 5,
        nights: 4,
        provenance: 'illustrative'
      },
      {
        id: 'evt-r4',
        roundNumber: 4,
        name: 'Round 4 — Madras Mid-Season Cup',
        circuit: 'Madras International Circuit',
        country: 'India (Chennai)',
        eventType: 'race_weekend',
        startDate: '2026-08-29',
        endDate: '2026-08-30',
        included: true,
        cancelled: false,
        travelTier: 'domestic',
        distanceKm: 350,
        crewCount: 5,
        nights: 3,
        provenance: 'illustrative'
      },
      {
        id: 'evt-r5',
        roundNumber: 5,
        name: 'Round 5 — Kari Championship Penultimate',
        circuit: 'Kari Motor Speedway',
        country: 'India (Coimbatore)',
        eventType: 'race_weekend',
        startDate: '2026-10-10',
        endDate: '2026-10-11',
        included: true,
        cancelled: false,
        travelTier: 'domestic',
        distanceKm: 480,
        crewCount: 5,
        nights: 3,
        provenance: 'illustrative'
      },
      {
        id: 'evt-r6',
        roundNumber: 6,
        name: 'Round 6 — Buddh Grand Finale',
        circuit: 'Buddh International Circuit',
        country: 'India (Greater Noida)',
        eventType: 'race_weekend',
        startDate: '2026-11-14',
        endDate: '2026-11-15',
        included: true,
        cancelled: false,
        travelTier: 'domestic',
        distanceKm: 1850,
        crewCount: 5,
        nights: 4,
        provenance: 'illustrative'
      }
    ],
    expenses: [
      {
        id: 'exp-reg',
        name: 'Championship Registration & FMSCI 4W Competition Licence',
        category: 'championship_registration',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(53_750),
        currency: 'INR',
        dueDate: '2026-01-20',
        actualPaidMinor: toMinor(53_750),
        nonRefundablePct: 100,
        provenance: 'illustrative',
        sourceId: 'src_evoindia_fmsci',
        notes: 'Illustrative ₹50,000 series grid registration + sourced ₹3,750 FMSCI National 4W Licence (incl. GST).'
      },
      {
        id: 'exp-lease-1',
        name: 'Formula Chassis Seasonal Lease — Tranche 1 (Mobilisation)',
        category: 'car_acquisition_leasing',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(80_000),
        currency: 'INR',
        dueDate: '2026-02-01',
        actualPaidMinor: toMinor(80_000),
        provenance: 'illustrative',
        sourceId: 'src_overdrive_india'
      },
      {
        id: 'exp-capex-telemetry',
        name: 'Onboard Telemetry & Pit Timing Hardware Kit (CapEx)',
        category: 'engineering',
        behavior: 'fixed',
        accountingClass: 'capex',
        amountMinor: toMinor(30_000),
        currency: 'INR',
        dueDate: '2026-02-05',
        actualPaidMinor: toMinor(30_000),
        provenance: 'illustrative',
        notes: 'Owned team asset (CapEx): impacts cash immediately, excluded from seasonal OpEx.'
      },
      {
        id: 'exp-insurance',
        name: 'Annual Track & Transit Liability Insurance Policy',
        category: 'insurance',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(40_000),
        currency: 'INR',
        dueDate: '2026-02-10',
        actualPaidMinor: toMinor(40_000),
        provenance: 'illustrative'
      },
      {
        id: 'exp-marketing',
        name: 'Livery Wrap, Sponsor Decals & Driver Racewear Compliance',
        category: 'marketing',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(22_550),
        currency: 'INR',
        dueDate: '2026-02-15',
        actualPaidMinor: toMinor(22_550),
        provenance: 'illustrative'
      },
      {
        id: 'exp-test-session',
        name: 'Official Test Track Hire, Tyres & Support Package',
        category: 'testing',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(50_000),
        currency: 'INR',
        eventOffsetDays: 0,
        appliesToEventTypes: ['official_test', 'private_test'],
        nonRefundablePct: 50,
        actualPaidMinor: toMinor(50_000),
        provenance: 'illustrative'
      },
      {
        id: 'exp-race-entry',
        name: 'Round Entry Fee (Per Race Weekend)',
        category: 'race_entry_fees',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(30_000),
        currency: 'INR',
        eventOffsetDays: -10,
        appliesToEventTypes: ['race_weekend'],
        nonRefundablePct: 80,
        provenance: 'illustrative',
        sourceId: 'src_overdrive_mrf'
      },
      {
        id: 'exp-race-tyres',
        name: 'Control Slick & Wet Tyre Allocation (2 Sets / Weekend)',
        category: 'tyres',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(44_000),
        currency: 'INR',
        eventOffsetDays: -7,
        appliesToEventTypes: ['race_weekend'],
        nonRefundablePct: 40,
        provenance: 'illustrative'
      },
      {
        id: 'exp-race-freight',
        name: 'Car Transporter Freight & Paddock Logistics',
        category: 'freight',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(22_000),
        currency: 'INR',
        eventOffsetDays: -5,
        appliesToEventTypes: ['race_weekend'],
        nonRefundablePct: 35,
        provenance: 'illustrative'
      },
      {
        id: 'exp-race-fuel',
        name: 'Control Race Fuel & Trackside Consumables',
        category: 'fuel',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(16_000),
        currency: 'INR',
        eventOffsetDays: -2,
        appliesToEventTypes: ['race_weekend'],
        nonRefundablePct: 10,
        provenance: 'illustrative'
      },
      {
        id: 'exp-race-travel-accomm',
        name: 'Crew & Driver Travel + Trackside Accommodation',
        category: 'travel',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(12_000),
        currency: 'INR',
        eventOffsetDays: -1,
        appliesToEventTypes: ['race_weekend'],
        nonRefundablePct: 25,
        provenance: 'illustrative'
      },
      {
        id: 'exp-race-crew',
        name: 'Race Engineer & Mechanics Weekend Retainer',
        category: 'engineering',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(21_000),
        currency: 'INR',
        eventOffsetDays: 0,
        appliesToEventTypes: ['race_weekend'],
        nonRefundablePct: 20,
        provenance: 'illustrative'
      },
      {
        id: 'exp-lease-2',
        name: 'Formula Chassis Seasonal Lease — Tranche 2',
        category: 'car_acquisition_leasing',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(80_000),
        currency: 'INR',
        dueDate: '2026-07-25',
        provenance: 'illustrative'
      },
      {
        id: 'exp-mid-maint',
        name: 'Mid-Season Gearbox Rebuild & Brake Caliper Service',
        category: 'maintenance',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(48_000),
        currency: 'INR',
        dueDate: '2026-08-15',
        provenance: 'illustrative'
      },
      {
        id: 'exp-spares-pack',
        name: 'Replacement Wishbone, Front Wing & Brake Pad Inventory',
        category: 'spare_parts',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(40_000),
        currency: 'INR',
        dueDate: '2026-09-30',
        provenance: 'illustrative'
      },
      {
        id: 'exp-admin-audit',
        name: 'Team Administration, Accounting & Compliance Filing',
        category: 'administration',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(24_000),
        currency: 'INR',
        dueDate: '2026-11-18',
        provenance: 'illustrative'
      }
    ],
    fundingSources: [
      {
        id: 'fund-driver-seed',
        name: 'Driver Personal Capital — Opening Season Tranche',
        counterparty: 'Lead Driver Family Syndicate',
        type: 'driver_contribution',
        currency: 'INR',
        contractedAmountMinor: toMinor(250_000),
        receivedAmountMinor: toMinor(250_000),
        expectedDate: '2026-01-15',
        receivedDate: '2026-01-15',
        status: 'received',
        confidencePct: 100,
        isCommitted: true,
        provenance: 'illustrative'
      },
      {
        id: 'fund-title-horizon',
        name: 'Horizon Mobility — Title Sponsorship Agreement',
        counterparty: 'Horizon Mobility Pvt. Ltd.',
        type: 'sponsorship',
        currency: 'INR',
        contractedAmountMinor: toMinor(800_000),
        receivedAmountMinor: toMinor(200_000),
        expectedDate: '2026-02-10',
        status: 'contracted_pending',
        confidencePct: 100,
        isCommitted: true,
        restrictions:
          '25% on livery launch; 40% net-45 post Q2 audit (20 Jul); 35% pre-finale activation.',
        sourceId: 'src_gotothegrid_cashflow',
        provenance: 'illustrative',
        tranches: [
          {
            id: 'tr-horizon-1',
            label: 'Tranche 1 — Mobilisation & Livery Reveal (25%)',
            dueDate: '2026-02-10',
            amountMinor: toMinor(200_000),
            receivedMinor: toMinor(200_000),
            status: 'received',
            confidencePct: 100
          },
          {
            id: 'tr-horizon-2',
            label: 'Tranche 2 — Mid-Season Corporate Disbursement (40%)',
            dueDate: '2026-07-20',
            amountMinor: toMinor(320_000),
            receivedMinor: 0,
            status: 'contracted_pending',
            confidencePct: 100
          },
          {
            id: 'tr-horizon-3',
            label: 'Tranche 3 — Finale Media Activation (35%)',
            dueDate: '2026-09-25',
            amountMinor: toMinor(280_000),
            receivedMinor: 0,
            status: 'contracted_pending',
            confidencePct: 100
          }
        ]
      },
      {
        id: 'fund-assoc-velocity',
        name: 'Velocity Lubricants — Technical Associate Partner',
        counterparty: 'Velocity Petrochem India',
        type: 'sponsorship',
        currency: 'INR',
        contractedAmountMinor: toMinor(200_000),
        receivedAmountMinor: 0,
        expectedDate: '2026-04-05',
        status: 'contracted_pending',
        confidencePct: 100,
        isCommitted: true,
        restrictions: 'Restricted to lubricants, spares & Round 2/4 paddock branding.',
        provenance: 'illustrative',
        tranches: [
          {
            id: 'tr-vel-1',
            label: 'Tranche 1 — Spring Activation (50%)',
            dueDate: '2026-04-05',
            amountMinor: toMinor(100_000),
            receivedMinor: 0,
            status: 'invoiced',
            confidencePct: 100
          },
          {
            id: 'tr-vel-2',
            label: 'Tranche 2 — Late-Season Activation (50%)',
            dueDate: '2026-08-20',
            amountMinor: toMinor(100_000),
            receivedMinor: 0,
            status: 'contracted_pending',
            confidencePct: 100
          }
        ]
      },
      {
        id: 'fund-driver-completion',
        name: 'Driver Finale Balance & Paddock Hospitality Allocation',
        counterparty: 'Driver Patron & VIP Guests',
        type: 'hospitality',
        currency: 'INR',
        contractedAmountMinor: toMinor(150_000),
        receivedAmountMinor: 0,
        expectedDate: '2026-10-30',
        status: 'contracted_pending',
        confidencePct: 100,
        isCommitted: true,
        provenance: 'illustrative'
      },
      {
        id: 'fund-prize-pool',
        name: 'Championship Podium Prize Pool (Expected)',
        counterparty: 'Championship Promoter',
        type: 'prize_money',
        currency: 'INR',
        contractedAmountMinor: toMinor(50_000),
        receivedAmountMinor: 0,
        expectedDate: '2026-11-20',
        status: 'pledged_uncontracted',
        confidencePct: 80,
        isCommitted: false,
        restrictions: 'Contingent on top-5 season standings.',
        provenance: 'illustrative'
      }
    ]
  };
}

export function createFormula4EuropeTemplate(): SeasonPlan {
  return {
    id: 'template-f4-europe',
    name: 'FIA Formula 4 Regional Campaign (EUR Template)',
    description:
      'Sourced benchmark template for a 6-round European regional F4 team entry (€180k–€240k tier) incorporating Pirelli/Hankook tyre sets, test days, and crash deposits.',
    championshipName: 'Regional Formula 4 Championship (Benchmark)',
    categoryTier: 'FIA Formula 4 (Junior Single-Seater)',
    seasonYear: 2026,
    baseCurrency: 'EUR',
    fxRatesToBase: buildFxRatesForBase('EUR'),
    fxLastUpdated: '2026-12-28',
    templateBadge: 'SOURCED BENCHMARK TEMPLATE',
    customCategories: [],
    updatedAt: '2026-12-28T00:00:00.000Z',
    assumptions: {
      openingCashMinor: toMinor(25_000),
      asOfDate: '2026-01-15',
      contingencyReserveTargetMinor: toMinor(20_000),
      tyreCostMultiplierPct: 100,
      travelFreightMultiplierPct: 100,
      fuelSparesMultiplierPct: 100,
      crewRateMultiplierPct: 100,
      sponsorDelayDays: 0,
      primarySponsorSurvivalPct: 100,
      prizeMoneyMultiplierPct: 100,
      fxShockPct: 0,
      extraTestDays: 0,
      extraTestDayCostMinor: toMinor(2_200),
      accidentDamageReserveMinor: 0,
      unexpectedMaintenanceMinor: 0,
      cashRecognitionMode: 'risk_adjusted'
    },
    events: [
      {
        id: 'f4-test-1',
        roundNumber: 0,
        name: 'Official Collective Pre-Season Test',
        circuit: 'Circuit de Barcelona-Catalunya',
        country: 'Spain',
        eventType: 'official_test',
        startDate: '2026-03-10',
        endDate: '2026-03-12',
        included: true,
        cancelled: false,
        travelTier: 'continental',
        distanceKm: 1100,
        crewCount: 6,
        nights: 4,
        provenance: 'sourced'
      },
      ...[
        { r: 1, name: 'Round 1 — Red Bull Ring', circuit: 'Red Bull Ring', country: 'Austria', s: '2026-04-17', e: '2026-04-19' },
        { r: 2, name: 'Round 2 — Monza', circuit: 'Autodromo Nazionale Monza', country: 'Italy', s: '2026-05-15', e: '2026-05-17' },
        { r: 3, name: 'Round 3 — Spa-Francorchamps', circuit: 'Circuit de Spa-Francorchamps', country: 'Belgium', s: '2026-06-26', e: '2026-06-28' },
        { r: 4, name: 'Round 4 — Hungaroring', circuit: 'Hungaroring', country: 'Hungary', s: '2026-07-24', e: '2026-07-26' },
        { r: 5, name: 'Round 5 — Mugello', circuit: 'Mugello Circuit', country: 'Italy', s: '2026-09-11', e: '2026-09-13' },
        { r: 6, name: 'Round 6 — Hockenheim Finale', circuit: 'Hockenheimring', country: 'Germany', s: '2026-10-09', e: '2026-10-11' }
      ].map((item) => ({
        id: `f4-r${item.r}`,
        roundNumber: item.r,
        name: item.name,
        circuit: item.circuit,
        country: item.country,
        eventType: 'race_weekend' as const,
        startDate: item.s,
        endDate: item.e,
        included: true,
        cancelled: false,
        travelTier: 'continental' as const,
        distanceKm: 850,
        crewCount: 6,
        nights: 4,
        provenance: 'sourced' as const
      }))
    ],
    expenses: [
      {
        id: 'f4-reg',
        name: 'Championship Entry & Grid Registration (Early Bird)',
        category: 'championship_registration',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(17_300),
        currency: 'EUR',
        dueDate: '2026-01-25',
        actualPaidMinor: toMinor(17_300),
        sourceId: 'src_godriveline_f4',
        provenance: 'sourced'
      },
      {
        id: 'f4-seat-deposit',
        name: 'Tatuus F4-T421 Team Seat Lease — Deposit & Pre-Season',
        category: 'car_acquisition_leasing',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(52_000),
        currency: 'EUR',
        dueDate: '2026-02-01',
        actualPaidMinor: toMinor(52_000),
        sourceId: 'src_evansgp_f4',
        provenance: 'sourced'
      },
      {
        id: 'f4-crash-deposit',
        name: 'Crash Damage Liability Deposit (Self-Insured Escrowed)',
        category: 'accident_damage',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(15_000),
        currency: 'EUR',
        dueDate: '2026-02-15',
        isDedicatedContingency: true,
        sourceId: 'src_evansgp_f4',
        provenance: 'sourced'
      },
      {
        id: 'f4-test-cost',
        name: 'Collective 3-Day Test Package (Track, Fuel & 3 Tyre Sets)',
        category: 'testing',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(9_500),
        currency: 'EUR',
        eventOffsetDays: -7,
        appliesToEventTypes: ['official_test', 'private_test'],
        sourceId: 'src_f4germany_planner',
        provenance: 'sourced'
      },
      {
        id: 'f4-event-tyres',
        name: 'Pirelli Control Tyres (3 Sets @ ~€1,000/set)',
        category: 'tyres',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(3_000),
        currency: 'EUR',
        eventOffsetDays: -7,
        appliesToEventTypes: ['race_weekend'],
        sourceId: 'src_godriveline_f4',
        provenance: 'sourced'
      },
      {
        id: 'f4-event-ops',
        name: 'Round Engineering, Mechanics, Fuel & Brakes Package',
        category: 'engineering',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(11_500),
        currency: 'EUR',
        eventOffsetDays: -3,
        appliesToEventTypes: ['race_weekend'],
        sourceId: 'src_evansgp_f4',
        provenance: 'illustrative'
      },
      {
        id: 'f4-event-travel',
        name: 'European Freight, Driver Flights & Paddock Hotels',
        category: 'travel',
        behavior: 'event_specific',
        accountingClass: 'opex',
        amountMinor: toMinor(4_200),
        currency: 'EUR',
        eventOffsetDays: -2,
        appliesToEventTypes: ['race_weekend'],
        sourceId: 'src_evansgp_f4',
        provenance: 'illustrative'
      },
      {
        id: 'f4-seat-mid',
        name: 'Team Seat Lease — Mid-Season Instalment',
        category: 'car_acquisition_leasing',
        behavior: 'fixed',
        accountingClass: 'opex',
        amountMinor: toMinor(32_000),
        currency: 'EUR',
        dueDate: '2026-06-15',
        provenance: 'illustrative',
        sourceId: 'src_evansgp_f4'
      }
    ],
    fundingSources: [
      {
        id: 'f4-driver-backing',
        name: 'Driver Family & Angel Syndicate',
        counterparty: 'Driver Backing Trust',
        type: 'driver_contribution',
        currency: 'EUR',
        contractedAmountMinor: toMinor(85_000),
        receivedAmountMinor: toMinor(45_000),
        expectedDate: '2026-01-20',
        status: 'contracted_pending',
        confidencePct: 100,
        isCommitted: true,
        provenance: 'illustrative',
        tranches: [
          { id: 'f4-d1', label: 'Initial Deposit', dueDate: '2026-01-20', amountMinor: toMinor(45_000), receivedMinor: toMinor(45_000), status: 'received', confidencePct: 100 },
          { id: 'f4-d2', label: 'Summer Instalment', dueDate: '2026-06-05', amountMinor: toMinor(40_000), receivedMinor: 0, status: 'contracted_pending', confidencePct: 100 }
        ]
      },
      {
        id: 'f4-sponsor-usd',
        name: 'North American Tech Partner (USD Contract — FX Exposed)',
        counterparty: 'Apex Cloud Corp (USD)',
        type: 'sponsorship',
        currency: 'USD',
        contractedAmountMinor: toMinor(95_000),
        receivedAmountMinor: toMinor(35_000),
        expectedDate: '2026-02-01',
        status: 'contracted_pending',
        confidencePct: 90,
        isCommitted: true,
        restrictions: 'Settled in USD — creates EUR/USD FX exposure.',
        provenance: 'illustrative',
        tranches: [
          { id: 'f4-u1', label: 'USD Tranche 1', dueDate: '2026-02-01', amountMinor: toMinor(35_000), receivedMinor: toMinor(35_000), status: 'received', confidencePct: 100 },
          { id: 'f4-u2', label: 'USD Tranche 2', dueDate: '2026-05-01', amountMinor: toMinor(30_000), receivedMinor: 0, status: 'contracted_pending', confidencePct: 95 },
          { id: 'f4-u3', label: 'USD Tranche 3', dueDate: '2026-08-15', amountMinor: toMinor(30_000), receivedMinor: 0, status: 'contracted_pending', confidencePct: 85 }
        ]
      },
      {
        id: 'f4-investor-equity',
        name: 'Motorsport Talent Management Advance',
        counterparty: 'Junior Driver Fund',
        type: 'investor_funding',
        currency: 'EUR',
        contractedAmountMinor: toMinor(42_000),
        receivedAmountMinor: 0,
        expectedDate: '2026-07-01',
        status: 'contracted_pending',
        confidencePct: 95,
        isCommitted: true,
        provenance: 'illustrative'
      }
    ]
  };
}

export function createUkClubMx5Template(): SeasonPlan {
  return {
    id: 'template-uk-mx5',
    name: 'UK Club Mazda MX-5 Cup Privateer (GBP Template)',
    description:
      'Sourced benchmark template for a 6-round UK 750MC / BRSCC Mazda MX-5 privateer season (£9.2k–£11.4k running cost plus £8k used car purchase CapEx).',
    championshipName: '750MC MX-5 Cup / BRSCC Club (Benchmark)',
    categoryTier: 'UK Club Tin-Top Motorsport',
    seasonYear: 2026,
    baseCurrency: 'GBP',
    fxRatesToBase: buildFxRatesForBase('GBP'),
    fxLastUpdated: '2026-12-28',
    templateBadge: 'SOURCED BENCHMARK TEMPLATE',
    customCategories: [],
    updatedAt: '2026-12-28T00:00:00.000Z',
    assumptions: {
      openingCashMinor: toMinor(6_500),
      asOfDate: '2026-01-15',
      contingencyReserveTargetMinor: toMinor(1_500),
      tyreCostMultiplierPct: 100,
      travelFreightMultiplierPct: 100,
      fuelSparesMultiplierPct: 100,
      crewRateMultiplierPct: 100,
      sponsorDelayDays: 0,
      primarySponsorSurvivalPct: 100,
      prizeMoneyMultiplierPct: 100,
      fxShockPct: 0,
      extraTestDays: 0,
      extraTestDayCostMinor: toMinor(420),
      accidentDamageReserveMinor: 0,
      unexpectedMaintenanceMinor: 0,
      cashRecognitionMode: 'risk_adjusted'
    },
    events: [
      { id: 'mx5-r1', roundNumber: 1, name: 'Round 1 — Brands Hatch Indy', circuit: 'Brands Hatch', country: 'UK', eventType: 'race_weekend', startDate: '2026-04-04', endDate: '2026-04-05', included: true, cancelled: false, travelTier: 'local', distanceKm: 180, crewCount: 2, nights: 1, provenance: 'sourced' },
      { id: 'mx5-r2', roundNumber: 2, name: 'Round 2 — Silverstone National', circuit: 'Silverstone', country: 'UK', eventType: 'race_weekend', startDate: '2026-05-09', endDate: '2026-05-10', included: true, cancelled: false, travelTier: 'local', distanceKm: 140, crewCount: 2, nights: 1, provenance: 'sourced' },
      { id: 'mx5-r3', roundNumber: 3, name: 'Round 3 — Donington Park', circuit: 'Donington Park', country: 'UK', eventType: 'race_weekend', startDate: '2026-06-13', endDate: '2026-06-14', included: true, cancelled: false, travelTier: 'local', distanceKm: 210, crewCount: 2, nights: 2, provenance: 'sourced' },
      { id: 'mx5-r4', roundNumber: 4, name: 'Round 4 — Oulton Park', circuit: 'Oulton Park', country: 'UK', eventType: 'race_weekend', startDate: '2026-07-18', endDate: '2026-07-19', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 320, crewCount: 2, nights: 2, provenance: 'sourced' },
      { id: 'mx5-r5', roundNumber: 5, name: 'Round 5 — Snetterton 300', circuit: 'Snetterton', country: 'UK', eventType: 'race_weekend', startDate: '2026-08-22', endDate: '2026-08-23', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 260, crewCount: 2, nights: 2, provenance: 'sourced' },
      { id: 'mx5-r6', roundNumber: 6, name: 'Round 6 — Cadwell Park', circuit: 'Cadwell Park', country: 'UK', eventType: 'race_weekend', startDate: '2026-09-26', endDate: '2026-09-27', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 290, crewCount: 2, nights: 2, provenance: 'sourced' }
    ],
    expenses: [
      { id: 'mx5-car-capex', name: 'Prepared Mk1/Mk3 Race MX-5 Acquisition (CapEx)', category: 'car_acquisition_leasing', behavior: 'fixed', accountingClass: 'capex', amountMinor: toMinor(8_000), currency: 'GBP', dueDate: '2026-01-25', actualPaidMinor: toMinor(8_000), sourceId: 'src_5club_750mc_mx5', provenance: 'sourced' },
      { id: 'mx5-reg', name: 'Club Membership (£95) & Championship Registration (£295)', category: 'championship_registration', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(390), currency: 'GBP', dueDate: '2026-02-01', actualPaidMinor: toMinor(390), sourceId: 'src_5club_750mc_mx5', provenance: 'sourced' },
      { id: 'mx5-safety', name: 'Motorsport UK Licence, ARDS & Safety Equipment Refresh', category: 'driver_expenses', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(1_350), currency: 'GBP', dueDate: '2026-02-10', sourceId: 'src_caterham_academy', provenance: 'sourced' },
      { id: 'mx5-entry', name: 'Race Weekend Entry Fee (Double/Triple Header)', category: 'race_entry_fees', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(460), currency: 'GBP', eventOffsetDays: -14, appliesToEventTypes: ['race_weekend'], sourceId: 'src_5club_750mc_mx5', provenance: 'sourced' },
      { id: 'mx5-tyres', name: 'Control Tyre Allocation (1 Set / Weekend @ £350)', category: 'tyres', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(350), currency: 'GBP', eventOffsetDays: -7, appliesToEventTypes: ['race_weekend'], sourceId: 'src_5club_750mc_mx5', provenance: 'sourced' },
      { id: 'mx5-fuel-spares', name: 'Fuel, Pads, Oil & Trailer Towing Logistics', category: 'fuel', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(520), currency: 'GBP', eventOffsetDays: -1, appliesToEventTypes: ['race_weekend'], sourceId: 'src_5club_750mc_mx5', provenance: 'sourced' },
      { id: 'mx5-maint', name: 'Mid-Season Clutch, Suspension & Alignment Service', category: 'maintenance', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(1_200), currency: 'GBP', dueDate: '2026-07-01', provenance: 'illustrative' }
    ],
    fundingSources: [
      { id: 'mx5-driver', name: 'Self-Funded Driver Capital', counterparty: 'Driver Savings', type: 'driver_contribution', currency: 'GBP', contractedAmountMinor: toMinor(9_500), receivedAmountMinor: toMinor(4_500), expectedDate: '2026-02-15', status: 'contracted_pending', confidencePct: 100, isCommitted: true, provenance: 'illustrative' },
      { id: 'mx5-local-sponsor', name: 'Regional Engineering B2B Sponsor', counterparty: 'Midlands CNC Ltd', type: 'sponsorship', currency: 'GBP', contractedAmountMinor: toMinor(4_000), receivedAmountMinor: toMinor(1_000), expectedDate: '2026-03-20', status: 'contracted_pending', confidencePct: 90, isCommitted: true, provenance: 'illustrative' },
      { id: 'mx5-merch', name: 'Club Merch & Trackday Passenger Rides', counterparty: 'Direct Fans / Trackdays', type: 'merchandise', currency: 'GBP', contractedAmountMinor: toMinor(1_200), receivedAmountMinor: 0, expectedDate: '2026-08-01', status: 'pledged_uncontracted', confidencePct: 70, isCommitted: false, provenance: 'illustrative' }
    ]
  };
}

export function createGt4CustomerTemplate(): SeasonPlan {
  return {
    id: 'template-gt4-customer',
    name: 'GT4 European Series Customer Entry (EUR Template)',
    description:
      'Sourced GT4 customer seat template based on SRO GT4 European Series entry fees (€30k reg + €5.4k/round) and €185k seasonal operational budget.',
    championshipName: 'GT4 European Series (Benchmark)',
    categoryTier: 'International GT4 Customer Racing',
    seasonYear: 2026,
    baseCurrency: 'EUR',
    fxRatesToBase: buildFxRatesForBase('EUR'),
    fxLastUpdated: '2026-12-28',
    templateBadge: 'SOURCED BENCHMARK TEMPLATE',
    customCategories: [],
    updatedAt: '2026-12-28T00:00:00.000Z',
    assumptions: {
      openingCashMinor: toMinor(35_000),
      asOfDate: '2026-01-10',
      contingencyReserveTargetMinor: toMinor(25_000),
      tyreCostMultiplierPct: 100,
      travelFreightMultiplierPct: 100,
      fuelSparesMultiplierPct: 100,
      crewRateMultiplierPct: 100,
      sponsorDelayDays: 0,
      primarySponsorSurvivalPct: 100,
      prizeMoneyMultiplierPct: 100,
      fxShockPct: 0,
      extraTestDays: 0,
      extraTestDayCostMinor: toMinor(3_200),
      accidentDamageReserveMinor: 0,
      unexpectedMaintenanceMinor: 0,
      cashRecognitionMode: 'risk_adjusted'
    },
    events: [
      { id: 'gt4-r1', roundNumber: 1, name: 'Round 1 — Paul Ricard', circuit: 'Circuit Paul Ricard', country: 'France', eventType: 'race_weekend', startDate: '2026-04-10', endDate: '2026-04-12', included: true, cancelled: false, travelTier: 'continental', distanceKm: 900, crewCount: 7, nights: 4, provenance: 'sourced' },
      { id: 'gt4-r2', roundNumber: 2, name: 'Round 2 — Brands Hatch', circuit: 'Brands Hatch', country: 'UK', eventType: 'race_weekend', startDate: '2026-05-02', endDate: '2026-05-03', included: true, cancelled: false, travelTier: 'continental', distanceKm: 750, crewCount: 7, nights: 4, provenance: 'sourced' },
      { id: 'gt4-r3', roundNumber: 3, name: 'Round 3 — Spa-Francorchamps', circuit: 'Circuit de Spa-Francorchamps', country: 'Belgium', eventType: 'race_weekend', startDate: '2026-06-27', endDate: '2026-06-28', included: true, cancelled: false, travelTier: 'continental', distanceKm: 450, crewCount: 7, nights: 5, provenance: 'sourced' },
      { id: 'gt4-r4', roundNumber: 4, name: 'Round 4 — Misano', circuit: 'Misano World Circuit', country: 'Italy', eventType: 'race_weekend', startDate: '2026-07-17', endDate: '2026-07-19', included: true, cancelled: false, travelTier: 'continental', distanceKm: 1150, crewCount: 7, nights: 4, provenance: 'sourced' },
      { id: 'gt4-r5', roundNumber: 5, name: 'Round 5 — Hockenheim', circuit: 'Hockenheimring', country: 'Germany', eventType: 'race_weekend', startDate: '2026-09-04', endDate: '2026-09-06', included: true, cancelled: false, travelTier: 'continental', distanceKm: 520, crewCount: 7, nights: 4, provenance: 'sourced' },
      { id: 'gt4-r6', roundNumber: 6, name: 'Round 6 — Zandvoort Finale', circuit: 'Circuit Zandvoort', country: 'Netherlands', eventType: 'race_weekend', startDate: '2026-10-16', endDate: '2026-10-18', included: true, cancelled: false, travelTier: 'continental', distanceKm: 480, crewCount: 7, nights: 4, provenance: 'sourced' }
    ],
    expenses: [
      { id: 'gt4-reg', name: 'SRO Full-Season Championship Registration', category: 'championship_registration', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(30_000), currency: 'EUR', dueDate: '2026-01-31', actualPaidMinor: toMinor(30_000), sourceId: 'src_gt4_euro_regs', provenance: 'sourced' },
      { id: 'gt4-entry', name: 'SRO Event Entry Fee (€5,400 / round)', category: 'race_entry_fees', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(5_400), currency: 'EUR', eventOffsetDays: -14, appliesToEventTypes: ['race_weekend'], sourceId: 'src_gt4_euro_regs', provenance: 'sourced' },
      { id: 'gt4-tyres', name: 'Pirelli GT4 Tyre Allocation (4 Sets / weekend)', category: 'tyres', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(5_200), currency: 'EUR', eventOffsetDays: -7, appliesToEventTypes: ['race_weekend'], sourceId: 'src_apexinsights_gt3', provenance: 'illustrative' },
      { id: 'gt4-team-ops', name: 'GT4 Customer Team Engineering, Mechanics & Car Running', category: 'mechanics', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(14_500), currency: 'EUR', eventOffsetDays: -2, appliesToEventTypes: ['race_weekend'], sourceId: 'src_motorsportengineer_rates', provenance: 'illustrative' },
      { id: 'gt4-crash', name: 'GT4 Crash Damage Excess Reserve', category: 'accident_damage', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(20_000), currency: 'EUR', dueDate: '2026-02-20', isDedicatedContingency: true, sourceId: 'src_apexinsights_gt3', provenance: 'illustrative' }
    ],
    fundingSources: [
      { id: 'gt4-am-driver', name: 'Bronze Driver Co-Share Seat Contribution', counterparty: 'Co-Driver Partner', type: 'driver_contribution', currency: 'EUR', contractedAmountMinor: toMinor(110_000), receivedAmountMinor: toMinor(50_000), expectedDate: '2026-02-01', status: 'contracted_pending', confidencePct: 100, isCommitted: true, provenance: 'illustrative' },
      { id: 'gt4-b2b-sponsor', name: 'Industrial Logistics Title Partner', counterparty: 'EuroFreight AG', type: 'sponsorship', currency: 'EUR', contractedAmountMinor: toMinor(95_000), receivedAmountMinor: toMinor(25_000), expectedDate: '2026-05-15', status: 'contracted_pending', confidencePct: 90, isCommitted: true, provenance: 'illustrative' }
    ]
  };
}

export function createGt3UsdEnduranceTemplate(): SeasonPlan {
  return {
    id: 'template-gt3-usd',
    name: 'GT3 Sprint & Endurance Program (USD Template)',
    description:
      'Sourced benchmark template for a North American / International GT3 customer program ($500k–$750k chassis tier; $2,400/set slick tyres; $1,000/day engineering crew).',
    championshipName: 'GT World Challenge America / Sprint Cup (Benchmark)',
    categoryTier: 'GT3 Pro-Am Customer Racing',
    seasonYear: 2026,
    baseCurrency: 'USD',
    fxRatesToBase: buildFxRatesForBase('USD'),
    fxLastUpdated: '2026-12-28',
    templateBadge: 'SOURCED BENCHMARK TEMPLATE',
    customCategories: [],
    updatedAt: '2026-12-28T00:00:00.000Z',
    assumptions: {
      openingCashMinor: toMinor(110_000),
      asOfDate: '2026-01-10',
      contingencyReserveTargetMinor: toMinor(50_000),
      tyreCostMultiplierPct: 100,
      travelFreightMultiplierPct: 100,
      fuelSparesMultiplierPct: 100,
      crewRateMultiplierPct: 100,
      sponsorDelayDays: 0,
      primarySponsorSurvivalPct: 100,
      prizeMoneyMultiplierPct: 100,
      fxShockPct: 0,
      extraTestDays: 0,
      extraTestDayCostMinor: toMinor(4_500),
      accidentDamageReserveMinor: 0,
      unexpectedMaintenanceMinor: 0,
      cashRecognitionMode: 'risk_adjusted'
    },
    events: [
      { id: 'gt3-r1', roundNumber: 1, name: 'Round 1 — Sonoma Raceway', circuit: 'Sonoma Raceway', country: 'USA', eventType: 'race_weekend', startDate: '2026-03-27', endDate: '2026-03-29', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 1200, crewCount: 9, nights: 4, provenance: 'sourced' },
      { id: 'gt3-r2', roundNumber: 2, name: 'Round 2 — COTA', circuit: 'Circuit of the Americas', country: 'USA', eventType: 'race_weekend', startDate: '2026-05-01', endDate: '2026-05-03', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 1900, crewCount: 9, nights: 4, provenance: 'sourced' },
      { id: 'gt3-r3', roundNumber: 3, name: 'Round 3 — Sebring', circuit: 'Sebring International Raceway', country: 'USA', eventType: 'race_weekend', startDate: '2026-06-12', endDate: '2026-06-14', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 1600, crewCount: 9, nights: 4, provenance: 'sourced' },
      { id: 'gt3-r4', roundNumber: 4, name: 'Round 4 — Road America', circuit: 'Road America', country: 'USA', eventType: 'race_weekend', startDate: '2026-08-14', endDate: '2026-08-16', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 1400, crewCount: 9, nights: 4, provenance: 'sourced' },
      { id: 'gt3-r5', roundNumber: 5, name: 'Round 5 — Indianapolis 8H Finale', circuit: 'Indianapolis Motor Speedway', country: 'USA', eventType: 'race_weekend', startDate: '2026-10-09', endDate: '2026-10-11', included: true, cancelled: false, travelTier: 'domestic', distanceKm: 1100, crewCount: 10, nights: 5, provenance: 'sourced' }
    ],
    expenses: [
      { id: 'gt3-reg', name: 'Series Full-Season Entry & Homologation Registration', category: 'championship_registration', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(85_000), currency: 'USD', dueDate: '2026-01-30', actualPaidMinor: toMinor(85_000), sourceId: 'src_apexinsights_gt3', provenance: 'illustrative' },
      { id: 'gt3-chassis-lease', name: 'GT3 Customer Car Seasonal Lease (Excl. Purchase)', category: 'car_acquisition_leasing', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(180_000), currency: 'USD', dueDate: '2026-02-15', actualPaidMinor: toMinor(90_000), sourceId: 'src_apexinsights_gt3', provenance: 'illustrative' },
      { id: 'gt3-tyres', name: 'Pirelli GT3 Slick & Wet Allocation (6 Sets / Event)', category: 'tyres', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(14_400), currency: 'USD', eventOffsetDays: -7, appliesToEventTypes: ['race_weekend'], sourceId: 'src_apexinsights_gt3', provenance: 'sourced' },
      { id: 'gt3-crew', name: 'Race Engineers, Data & Mechanic Trackside Crew', category: 'engineering', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(19_500), currency: 'USD', eventOffsetDays: -2, appliesToEventTypes: ['race_weekend'], sourceId: 'src_motorsportengineer_rates', provenance: 'illustrative' },
      { id: 'gt3-freight', name: '18-Wheeler Transporter, Fuel & Paddock Logistics', category: 'freight', behavior: 'event_specific', accountingClass: 'opex', amountMinor: toMinor(11_000), currency: 'USD', eventOffsetDays: -4, appliesToEventTypes: ['race_weekend'], sourceId: 'src_motorsportengineer_rates', provenance: 'illustrative' },
      { id: 'gt3-insurance', name: 'Track Accident Excess Policy (Deductible Reserve)', category: 'insurance', behavior: 'fixed', accountingClass: 'opex', amountMinor: toMinor(45_000), currency: 'USD', dueDate: '2026-03-01', isDedicatedContingency: true, sourceId: 'src_apexinsights_gt3', provenance: 'sourced' }
    ],
    fundingSources: [
      { id: 'gt3-bronze', name: 'Bronze Gentleman Driver Capital', counterparty: 'Am Partner', type: 'driver_contribution', currency: 'USD', contractedAmountMinor: toMinor(320_000), receivedAmountMinor: toMinor(160_000), expectedDate: '2026-02-01', status: 'contracted_pending', confidencePct: 100, isCommitted: true, provenance: 'illustrative' },
      { id: 'gt3-sponsor', name: 'B2B FinTech Title Partnership', counterparty: 'Meridian Pay Corp', type: 'sponsorship', currency: 'USD', contractedAmountMinor: toMinor(260_000), receivedAmountMinor: toMinor(60_000), expectedDate: '2026-05-15', status: 'contracted_pending', confidencePct: 90, isCommitted: true, provenance: 'illustrative' }
    ]
  };
}

export const ALL_SAMPLE_TEMPLATES: SeasonPlan[] = [
  createPrimaryCaseStudyPlan(),
  createFormula4EuropeTemplate(),
  createUkClubMx5Template(),
  createGt4CustomerTemplate(),
  createGt3UsdEnduranceTemplate()
];
