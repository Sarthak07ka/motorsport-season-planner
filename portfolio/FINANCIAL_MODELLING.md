# Financial Modelling Methodology

## 1. Integer Minor-Unit Currency Engine
To eliminate IEEE-754 floating-point drift across hundreds of date-stamped transactions and multi-currency conversions, all internal monetary quantities are stored and accumulated in **integer minor units** (`paise` for INR, `pence` for GBP, `cents` for EUR/USD = `1/100` major unit).
- Scaling by scenario multipliers (`tyreCostMultiplierPct`, `travelFreightMultiplierPct`, `confidencePct`, `nonRefundablePct`) applies deterministic half-up integer rounding (`Math.round(absMinor * pct / 100)`).
- Foreign exchange conversions convert each transaction line from its native currency to `baseCurrency` using the documented FX table plus optional `fxShockPct` (applied strictly to non-base transactions).

## 2. Accounting Distinctions Enforced
1. **Profitability vs. Liquidity**:
   - **Season Operating Profit** = `Recognized Season Revenue − Operating Expenditure (OpEx)`.
   - **Cash Balance / Liquidity** = `Opening Cash + Cumulative Dated Receipts − Cumulative Dated Payments` (including CapEx asset purchases and deposits on their exact settlement dates).
2. **CapEx vs. OpEx**:
   - Purchases tagged `capex` (e.g., team telemetry kit or race car acquisition) reduce cash immediately on the payment date in the cash-flow engine without distorting seasonal operating margins (`OpEx`).
3. **Revenue Recognition vs. Cash Receipt**:
   - Funding sources separate `receivedAmountMinor` (banked cash), `contractedCommittedMinor` (legally binding receivables), `expectedRiskAdjustedMinor` (`Received + SUM(Outstanding × Confidence%)`), and `speculativeUncontractedMinor` (uncommitted prize/commercial targets).
   - Default recognition never counts uncontracted speculative pledges as guaranteed cash.
4. **Calendar-Driven Event Cost Expansion**:
   - Line items tagged `event_specific` dynamically emit dated cash outflows anchored to `event.startDate + eventOffsetDays` for every included event.
   - Toggling an event off (`included = false`) removes its outflows cleanly; marking an event `cancelled = true` retains only `nonRefundablePct` sunk obligations.

## 3. Date-Aware Liquidity & Reserve-Adjusted Floor
Entries sort chronologically by UTC ISO date (`YYYY-MM-DD`), settling intra-day inflows prior to outflows. End-of-day closing balances yield:
- `minimumCashBalanceMinor` and `minimumCashDate`
- `dateOfFirstShortfall` (first calendar date closing cash `< 0`)
- `peakFundingGapMinor = max(0, -minimumCashBalanceMinor)`
- `reserveAdjustedMinCashMinor = minimumCashBalanceMinor - contingencyReserveTargetMinor`
- `additionalCapitalRequiredMinor = max(0, contingencyReserveTargetMinor - minimumCashBalanceMinor)`

## 4. Sensitivity & Seeded Monte Carlo Simulation
- **One-at-a-Time Tornado Analysis**: Evaluates low/high perturbations across 7 independent operational drivers (`sponsorDelayDays`, `tyreCostMultiplierPct`, `travelFreightMultiplierPct`, `primarySponsorSurvivalPct`, `accidentDamageReserveMinor`, `extraTestDays`, `fxShockPct`) and ranks drivers by total liquidity swing (`highMinCash - lowMinCash`).
- **Deterministic Seeded Monte Carlo**: Uses a 32-bit `Mulberry32` PRNG (`mulberry32(seed)`) so every seed reproduces bit-identical distributions. Models triangular cost inflation, round-level Bernoulli + triangular crash damage shocks, normally distributed sponsor payment timing jitter, and tranche default probabilities across monthly closing cash percentiles (`P10`, `P50`, `P90`) plus Conditional Value at Risk (`CVaR 10%`).
