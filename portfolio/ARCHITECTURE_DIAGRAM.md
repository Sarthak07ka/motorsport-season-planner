# Architecture Diagram — Motorsport Season Planner

```mermaid
flowchart TD
    UI["React 19 + Tailwind CSS Workstation\n9 Workspaces + Interactive Sliders + Recharts"]
    Engine["Pure TypeScript Financial Engine (src/engine/)\nInteger Minor Units (paise / pence / cents)"]
    Cashflow["cashflow.ts\nDate-Aware Expansion & Period Buckets"]
    Ledger["ledger.ts\nOpEx vs CapEx, Profitability vs Liquidity"]
    Risk["risk.ts\n9 Risk Detectors + Counterfactual Fixes"]
    Scenarios["scenarios.ts & montecarlo.ts\n13 Presets, Tornado, Seeded PRNG"]
    Decisions["decisions.ts\nPre-Commit Delta Preview"]
    Storage["storage/indexedDb.ts\nLocal-First Persistence + JSON Schema"]
    Exports["exports/\nExcelJS (Live Formulas) • jsPDF • CSV"]
    Data["data/\nSource Registry • FX Rates • 5 Templates"]

    UI --> Engine
    Engine --> Cashflow
    Engine --> Ledger
    Engine --> Risk
    Engine --> Scenarios
    Engine --> Decisions
    UI --> Storage
    UI --> Exports
    Data --> Engine
    Data --> UI
```

## Module Ownership
- **`src/engine/`**: Zero DOM dependencies; deterministically unit-tested via Vitest.
- **`src/data/`**: Public source registry + multi-currency templates (`INR`, `EUR`, `GBP`, `USD`).
- **`src/storage/`**: IndexedDB (`motorsport_season_planner_v1`) with `localStorage` fallback.
- **`src/exports/`**: Client-side workbook, PDF dossier, and CSV serialization.
- **`src/workspaces/`**: 9 interconnected financial & operational workspaces.
