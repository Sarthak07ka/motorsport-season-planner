# AGENTS.md — Motorsport Season Planner

## Project Overview
Motorsport Season Planner (`motorsport-season-planner`) is a local-first financial planning, date-aware cash-flow intelligence, scenario/Monte Carlo simulation, and operational risk management workstation for racing teams and independent drivers.

## Strict Multi-Agent & Provider Rules
- **Allowed Providers**: Antigravity (`antigravity` / `gemini-4-hydrogen` / `gemini-helium`) and OpenCode (`opencode/*` models).
- **Prohibited Providers**: Do NOT invoke OpenAI / Codex / GPT models (`codex` or `gpt-*`).
- **Source Provenance**: Always separate:
  1. `sourced`: verified public figures with source registry IDs
  2. `user_entered`: manual inputs/edits by the operator
  3. `calculated`: deterministic engine outputs
  4. `illustrative`: clearly labelled synthetic educational/case-study figures

## Architectural Boundaries
1. **Financial Engine (`src/engine/`)** is 100% pure TypeScript with ZERO React/DOM/browser dependencies.
   - All monetary calculations operate on **integer minor currency units** (e.g., paise for INR, pence for GBP, cents for EUR/USD) rounded via deterministic half-up integer math.
   - Never use raw floating-point arithmetic for ledger totals, cash balances, or currency conversions.
   - Every engine metric must be independently unit-tested with Vitest.
2. **Data & Persistence (`src/data/`, `src/storage/`)**:
   - Local-first IndexedDB persistence with automatic fallback and full JSON import/export.
   - Includes `sourceRegistry.ts`, `fxRates.ts`, and clearly labelled championship templates + the primary ₹41,300 midseason shortfall illustrative case study.
3. **Export Engine (`src/exports/`)**:
   - Produces genuine `.xlsx` (ExcelJS with live Excel formulas & editable assumptions), `.pdf` (jsPDF + autoTable), and RFC-4180 `.csv` reports.
4. **UI Workspaces (`src/workspaces/`, `src/components/`)**:
   - Institutional financial workstation aesthetic (light precision slate/chalk surfaces or deep graphite/slate telemetry panels, tabular numeric alignment, high contrast, zero racing-game gimmicks).
   - Interactive sliders update assumptions smoothly and drive real-time recalculation across all 9 workspaces.

## Verification Standards
- `npm test` (Vitest) must pass 100% of unit/integration tests, including ₹41,300 case study reconciliation, edge cases (zero revenue, negative cash, delays, multi-currency, cancellation, duplicates, extreme inputs), Monte Carlo seed determinism, and ExcelJS formula generation.
- `npm run build` (`tsc -b && vite build`) must succeed cleanly with zero TypeScript or bundler errors.
- Playwright browser E2E suite must verify navigation, sliders, scenario mutations, persistence, exports, desktop & mobile layouts, and capture verified screenshots.
