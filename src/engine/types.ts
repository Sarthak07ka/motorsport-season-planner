export type CurrencyCode = 'INR' | 'GBP' | 'EUR' | 'USD';

export type ProvenanceTag = 'sourced' | 'user_entered' | 'calculated' | 'illustrative';

export type CostBehavior = 'fixed' | 'recurring' | 'event_specific' | 'variable';

export type AccountingClass = 'opex' | 'capex';

export type EventType = 'race_weekend' | 'official_test' | 'private_test';

export type TravelTier = 'local' | 'domestic' | 'continental' | 'flyaway';

export type StandardExpenseCategory =
  | 'championship_registration'
  | 'race_entry_fees'
  | 'car_acquisition_leasing'
  | 'tyres'
  | 'fuel'
  | 'spare_parts'
  | 'maintenance'
  | 'accident_damage'
  | 'engineering'
  | 'mechanics'
  | 'driver_expenses'
  | 'travel'
  | 'accommodation'
  | 'freight'
  | 'insurance'
  | 'testing'
  | 'marketing'
  | 'administration'
  | 'contingency_reserves'
  | 'custom';

export type FundingSourceType =
  | 'sponsorship'
  | 'driver_contribution'
  | 'investor_funding'
  | 'prize_money'
  | 'merchandise'
  | 'hospitality'
  | 'other_commercial';

export type PaymentStatus =
  | 'received'
  | 'contracted_pending'
  | 'invoiced'
  | 'pledged_uncontracted'
  | 'delayed'
  | 'defaulted';

export type CashRecognitionMode = 'contracted_only' | 'risk_adjusted' | 'all_projected';

export interface CalendarEvent {
  id: string;
  roundNumber: number;
  name: string;
  circuit: string;
  country: string;
  eventType: EventType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  included: boolean;
  cancelled: boolean;
  travelTier: TravelTier;
  distanceKm: number;
  crewCount: number;
  nights: number;
  extraOpsCostMinor?: number;
  notes?: string;
  provenance: ProvenanceTag;
  /** Optional scientific MILP & stochastic risk attributes */
  isMandatory?: boolean;
  championshipValue?: number;
  crashRiskMultiplier?: number;
}

export interface ExpenseItem {
  id: string;
  name: string;
  category: StandardExpenseCategory;
  customCategoryName?: string;
  behavior: CostBehavior;
  accountingClass: AccountingClass;
  /** Integer minor currency units (e.g. paise, pence, cents) per unit/occurrence/month/lump */
  amountMinor: number;
  currency: CurrencyCode;
  quantity?: number;
  unitLabel?: string;
  dueDate?: string; // for fixed / variable
  recurringStartMonth?: string; // YYYY-MM
  recurringEndMonth?: string; // YYYY-MM
  recurringDayOfMonth?: number;
  eventOffsetDays?: number; // for event_specific relative to event.startDate
  appliesToEventTypes?: EventType[];
  nonRefundablePct?: number; // 0..100 when event is cancelled
  actualPaidMinor?: number;
  isDedicatedContingency?: boolean;
  provenance: ProvenanceTag;
  sourceId?: string;
  notes?: string;
}

export interface FundingTranche {
  id: string;
  label: string;
  dueDate: string; // YYYY-MM-DD
  amountMinor: number;
  receivedMinor: number;
  status: PaymentStatus;
  confidencePct: number; // 0..100
}

export interface FundingSource {
  id: string;
  name: string;
  counterparty: string;
  type: FundingSourceType;
  currency: CurrencyCode;
  contractedAmountMinor: number;
  receivedAmountMinor: number;
  expectedDate: string; // YYYY-MM-DD
  receivedDate?: string; // YYYY-MM-DD
  status: PaymentStatus;
  confidencePct: number; // 0..100
  isCommitted: boolean;
  restrictions?: string;
  tranches?: FundingTranche[];
  provenance: ProvenanceTag;
  sourceId?: string;
  notes?: string;
}

export interface ScenarioAssumptions {
  openingCashMinor: number;
  asOfDate: string;
  contingencyReserveTargetMinor: number;
  tyreCostMultiplierPct: number; // 100 = 1.0x
  travelFreightMultiplierPct: number; // 100 = 1.0x
  fuelSparesMultiplierPct: number; // 100 = 1.0x
  crewRateMultiplierPct: number; // 100 = 1.0x
  sponsorDelayDays: number; // positive delays sponsor cash; negative accelerates
  primarySponsorSurvivalPct: number; // 100 = 100% intact; 0 = primary sponsor withdrawn
  prizeMoneyMultiplierPct: number; // 100 = 1.0x
  fxShockPct: number; // applied to non-base currency transactions
  extraTestDays: number;
  extraTestDayCostMinor: number;
  accidentDamageReserveMinor: number;
  accidentShockDate?: string;
  unexpectedMaintenanceMinor: number;
  unexpectedMaintenanceDate?: string;
  cashRecognitionMode: CashRecognitionMode;
}

export interface SeasonPlan {
  id: string;
  name: string;
  description: string;
  championshipName: string;
  categoryTier: string;
  seasonYear: number;
  baseCurrency: CurrencyCode;
  /** Exchange rates: how many baseCurrency units equal 1 unit of key currency */
  fxRatesToBase: Record<CurrencyCode, number>;
  fxLastUpdated: string;
  isIllustrativeCaseStudy?: boolean;
  templateBadge: 'ILLUSTRATIVE CASE STUDY' | 'SOURCED BENCHMARK TEMPLATE' | 'CUSTOM USER PLAN';
  events: CalendarEvent[];
  expenses: ExpenseItem[];
  fundingSources: FundingSource[];
  assumptions: ScenarioAssumptions;
  customCategories: string[];
  updatedAt: string;
}

export interface CashLedgerEntry {
  id: string;
  date: string;
  title: string;
  direction: 'inflow' | 'outflow';
  amountMinor: number; // positive magnitude in base currency minor units
  originalAmountMinor: number;
  originalCurrency: CurrencyCode;
  categoryOrSourceType: string;
  accountingClass: AccountingClass | 'funding';
  certaintyTier?: 'received' | 'contracted' | 'expected' | 'speculative';
  eventId?: string;
  eventName?: string;
  sourceItemId: string;
  isCommittedCash: boolean;
  runningBalanceMinor: number;
  provenance: ProvenanceTag;
}

export interface CashPeriodSummary {
  periodKey: string;
  label: string;
  startDate: string;
  endDate: string;
  openingCashMinor: number;
  receiptsMinor: number;
  paymentsMinor: number;
  netMovementMinor: number;
  closingCashMinor: number;
  cumulativeNetFlowMinor: number;
  reserveAdjustedClosingMinor: number;
}

export interface ValidationIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  field: string;
  message: string;
}

export interface CategoryBreakdownItem {
  category: string;
  label: string;
  budgetedMinor: number;
  actualPaidMinor: number;
  opexMinor: number;
  capexMinor: number;
  sharePct: number;
}

export interface FundingSummary {
  receivedMinor: number;
  contractedCommittedMinor: number; // received + contracted pending/invoiced
  expectedRiskAdjustedMinor: number; // received + weighted outstanding
  totalProjectedUnadjustedMinor: number; // face value of all non-defaulted items
  outstandingContractedMinor: number;
  speculativeUncontractedMinor: number;
  largestSponsorSharePct: number;
  largestSponsorName: string;
  /** Rhoades (1993) Herfindahl-Hirschman Index (0..10,000) across funding counterparties */
  hhiConcentration?: number;
}

export interface FinancialEvaluation {
  planId: string;
  baseCurrency: CurrencyCode;
  validationIssues: ValidationIssue[];
  // Budget & P&L
  totalSeasonBudgetMinor: number; // OpEx + CapEx + Dedicated Contingency
  projectedOpexMinor: number;
  projectedCapexMinor: number;
  dedicatedContingencyMinor: number;
  actualPaidToDateMinor: number;
  budgetUtilisationPct: number;
  recognizedOperatingRevenueMinor: number; // risk-adjusted revenue excluding speculative unless mode
  operatingProfitMinor: number; // Revenue - OpEx (Profitability!)
  // Funding
  funding: FundingSummary;
  // Liquidity & Cash Flow
  openingCashMinor: number;
  totalCashReceiptsMinor: number;
  totalCashPaymentsMinor: number;
  projectedSeasonEndCashMinor: number;
  minimumCashBalanceMinor: number;
  minimumCashDate: string;
  dateOfFirstShortfall: string | null;
  peakFundingGapMinor: number; // max(0, -minimumCashBalanceMinor)
  reserveTargetMinor: number;
  reserveAdjustedMinCashMinor: number; // minimumCashBalanceMinor - reserveTargetMinor
  additionalCapitalRequiredMinor: number; // max(0, reserveTargetMinor - minimumCashBalanceMinor)
  financialRunwayDays: number | null; // null = solvent entire season
  solventFullSeason: boolean;
  // Breakdowns & Ledgers
  ledger: CashLedgerEntry[];
  weeklyCashFlow: CashPeriodSummary[];
  monthlyCashFlow: CashPeriodSummary[];
  eventCashFlow: CashPeriodSummary[];
  categoryBreakdown: CategoryBreakdownItem[];
  upcomingObligations: CashLedgerEntry[];
  eventCostSummary: Array<{
    eventId: string;
    name: string;
    date: string;
    included: boolean;
    cancelled: boolean;
    costMinor: number;
  }>;
  foreignCurrencyExposurePct: number;
}

export type RiskSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface FinancialRiskItem {
  id: string;
  code:
    | 'CASH_SHORTFALL'
    | 'SPONSOR_CONCENTRATION'
    | 'DELAYED_PAYMENTS'
    | 'BUDGET_OVERRUN'
    | 'LOW_CONTINGENCY'
    | 'HIGH_COST_EVENT'
    | 'CONCENTRATED_OBLIGATIONS'
    | 'FX_EXPOSURE'
    | 'FUNDING_UNCERTAINTY';
  title: string;
  severity: RiskSeverity;
  metricValue: string;
  thresholdValue: string;
  description: string;
  affectedDates?: string;
}

export interface CalculatedRecommendation {
  id: string;
  riskCode: FinancialRiskItem['code'];
  title: string;
  rationale: string;
  impactSummary: string;
  deltaMinCashMinor: number;
  deltaSeasonEndCashMinor: number;
  deltaOperatingProfitMinor: number;
  eliminatesShortfall: boolean;
  patchAssumptions?: Partial<ScenarioAssumptions>;
  patchEventToggleId?: string;
}

export interface SensitivityBar {
  variableKey: string;
  label: string;
  lowLabel: string;
  highLabel: string;
  baseMinCashMinor: number;
  lowMinCashMinor: number;
  highMinCashMinor: number;
  liquiditySwingMinor: number;
  baseProfitMinor: number;
  lowProfitMinor: number;
  highProfitMinor: number;
  profitSwingMinor: number;
}

export interface MonteCarloConfig {
  seed: number;
  iterations: number;
  tyreVolatilityPct: number; // +/- range %
  travelVolatilityPct: number; // +/- range %
  crashProbabilityPerRoundPct: number; // 0..100
  crashCostMeanMinor: number;
  crashCostMaxMinor: number;
  sponsorDelayStdDays: number;
  sponsorDefaultProbabilityPct: number;
  /** Optional Iman-Conover (1982) rank correlation & Gullwing insurance parameters */
  enableImanConover?: boolean;
  enableInsurancePolicy?: boolean;
  insuranceExcessMinor?: number;
  insuranceSumInsuredMinor?: number;
  insurancePartsSharePct?: number;
  insuranceLabourCapPctOfParts?: number;
  insuranceClaimLagDays?: number;
}

export interface MonteCarloSeriesPoint {
  periodLabel: string;
  date: string;
  p10Minor: number;
  p50Minor: number;
  p90Minor: number;
  deterministicMinor: number;
}

export interface SpearmanSensitivityDriver {
  driver: string;
  correlation: number;
}

export interface MonteCarloResult {
  config: MonteCarloConfig;
  probShortfallPct: number;
  probReserveBreachPct: number;
  expectedMinCashMinor: number;
  p10MinCashMinor: number;
  p50MinCashMinor: number;
  p90MinCashMinor: number;
  cvar10MinCashMinor: number;
  p10EndCashMinor: number;
  p50EndCashMinor: number;
  p90EndCashMinor: number;
  fanChartSeries: MonteCarloSeriesPoint[];
  limitations: string[];
  /** Coherent tail risk, Wilson 95% CI, and Spearman sensitivity drivers */
  var95GapMinor?: number;
  cvar95GapMinor?: number;
  probShortfallCi95?: [number, number];
  spearmanSensitivities?: SpearmanSensitivityDriver[];
}

export interface OperationalDecisionConfig {
  addExtraRace: boolean;
  extraRaceCostMinor: number;
  extraRaceDate: string;
  skipEventId: string | null;
  hireExtraEngineer: boolean;
  engineerPerEventCostMinor: number;
  tyreSupplierDeltaPct: number; // -25..+25
  extraTestingDays: number;
  sponsorTimingShiftDays: number; // negative = earlier
  contingencyInjectionMinor: number;
  contingencyInjectionDate: string;
  transportAccommDeltaPct: number; // -30..+30
}

export interface SourceRegistryEntry {
  id: string;
  title: string;
  publisher: string;
  url: string;
  publicationDate: string;
  categories: string[];
  currencies: CurrencyCode[];
  keyFigures: string;
  limitations: string;
  sourceType?: 'Regulatory PDF' | 'Statutory Filing' | 'Policy Document' | 'Peer-Reviewed Paper' | 'Industry Benchmark';
}

export interface ChampionshipBenchmark {
  id: string;
  name: string;
  organizer: string;
  category: string;
  currency: CurrencyCode;
  seasonBudgetRange: string;
  entryFeeBenchmark: string;
  tyreAllocationRule: string;
  testingRestriction: string;
  insuranceStandard: string;
  sourceIds: string[];
}

export interface RobustOptimizationParams {
  availableEventBudgetMinor: number;
  gamma: number;
  shockBandPct: number;
  minTestsRequired: number;
}

export interface RobustEventAllocation {
  eventId: string;
  eventName: string;
  roundNumber: number;
  eventType: EventType;
  isMandatory: boolean;
  selected: boolean;
  nominalCostMinor: number;
  worstCaseShockMinor: number;
  worstCaseCostMinor: number;
  utilityValue: number;
}

export interface RobustOptimizationResult {
  status: 'optimal' | 'infeasible';
  isGloballyOptimal: boolean;
  gamma: number;
  shockBandPct: number;
  availableBudgetMinor: number;
  objectiveValue: number;
  totalNominalCostMinor: number;
  robustWorstCaseCostMinor: number;
  robustBudgetBufferMinor: number;
  selectedCount: number;
  droppedEventIds: string[];
  droppedEventNames: string[];
  allocations: RobustEventAllocation[];
  solverMethod: string;
  mathematicalNote: string;
}
