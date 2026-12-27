# Known Limitations & Future Development Opportunities

## Known Limitations
1. **Mid-Market Reference FX Rates**: Default `INR`/`GBP`/`EUR`/`USD` conversion rates reflect late-December 2026 market estimates (`1 USD ≈ ₹92.90`, `1 GBP ≈ ₹118.85`, `1 EUR ≈ ₹99.42`) and exclude live FX feeds or bank cross-border spread fees (typically 0.5%–2.5%). Users can stress FX rates via the Scenario Lab FX Shock slider or override `fxRatesToBase` inside exported JSON scenarios.
2. **Bounded Shock Margins & Rank Copula Scope**: The Monte Carlo simulator supports Iman-Conover (1982) Cholesky rank correlation across crash environment, travel/freight, sponsor payment delay, and tyre drift; however, bounded symmetric triangular tyre/travel distributions and fixed Bernoulli default draws exclude extreme unbounded tail copula crises or private team crash telemetry not publicly disclosed.
3. **Single-Entity Cash Pooling & Tax Accounting**: The model treats cash across a single treasury pool and does not compute multi-jurisdiction GST/VAT reclaims, withholding taxes on prize money, or depreciation tax shields.
4. **Robust MILP Interval Uncertainty**: Bertsimas & Sim (2004) calendar optimisation guards against any `Γ` simultaneous bounded `+δ%` event cost shocks (`src/engine/optimizer.ts`) rather than unbounded catastrophic tail losses outside the shock band.

## Future Development Opportunities
1. **Live Federation & FX Connectors**: Automatic FX rate syncing and FIA/SRO/FMSCI seasonal calendar ICS ingestion.
2. **Multi-Car Paddock Sharing**: Shared fixed-overhead allocation across 2–4 car entries (e.g., splitting transporter freight and lead race engineer retainers across drivers).
3. **GST / VAT Recovery Timing Engine**: Separate reclaimable VAT cash outflows from net P&L expense recognition for European/UK customer teams.
4. **Bank & Accounting Feed Reconciliation**: CSV/OFX bank statement matching against scheduled ledger obligations for live variance tracking mid-season.
