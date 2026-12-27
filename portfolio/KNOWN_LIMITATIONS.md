# Known Limitations & Future Development Opportunities

## Known Limitations
1. **Mid-Market Reference FX Rates**: Default `INR`/`GBP`/`EUR`/`USD` conversion rates reflect late-December 2026 market estimates (`1 USD ≈ ₹92.90`, `1 GBP ≈ ₹118.85`, `1 EUR ≈ ₹99.42`) and exclude live FX feeds or bank cross-border spread fees (typically 0.5%–2.5%). Users can stress FX rates via the Scenario Lab FX Shock slider or override `fxRatesToBase` inside exported JSON scenarios.
2. **Monte Carlo Independence Assumption**: The stochastic engine models independent draws across tyre inflation, travel inflation, per-round crash probability, and sponsor delay/default. In real motorsport crises, sponsor defaults and multi-round cancellations often correlate with broader macroeconomic downturns.
3. **Single-Entity Cash Pooling & Tax Accounting**: The model treats cash across a single treasury pool and does not compute multi-jurisdiction GST/VAT reclaims, withholding taxes on prize money, or depreciation tax shields.
4. **Local-First Browser Storage**: Scenarios persist locally in browser IndexedDB (`localStorage` fallback) rather than a cloud multi-user SQL backend; cross-device transfer uses JSON scenario export/import.

## Future Development Opportunities
1. **Live Federation & FX Connectors**: Automatic FX rate syncing and FIA/SRO/FMSCI seasonal calendar ICS ingestion.
2. **Multi-Car Paddock Sharing**: Shared fixed-overhead allocation across 2–4 car entries (e.g., splitting transporter freight and lead race engineer retainers across drivers).
3. **GST / VAT Recovery Timing Engine**: Separate reclaimable VAT cash outflows from net P&L expense recognition for European/UK customer teams.
4. **Bank & Accounting Feed Reconciliation**: CSV/OFX bank statement matching against scheduled ledger obligations for live variance tracking mid-season.
