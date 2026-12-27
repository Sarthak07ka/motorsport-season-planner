# Test & Validation Results — Motorsport Season Planner

## 1. TypeScript Static Verification
- Command: `npx tsc --noEmit` and `npm run build` (`tsc -b && vite build`)
- Result: **0 TypeScript errors**, clean Vite bundle (`dist/index.html` + code-split chunks, built in 2.23s).

## 2. Deterministic Financial Engine & Export Suite (Vitest)
- Command: `npm test` (`vitest run`)
- Result: **6 / 6 test files passed, 27 / 27 tests passed** (497ms total duration):
  - `tests/unit/caseStudy.test.ts` (3 tests): verifies exact INR ₹41,300 mid-season cash trough (`-4,130,000` paise on `2026-06-18`, first crossing below zero on `2026-06-16`), `+₹1,31,700` Operating Surplus, `+₹2,21,700` Season-End Cash, `contracted_only` mode parity, and shortfall elimination via `-35d` sponsorship acceleration.
  - `tests/unit/decisionsAndRisk.test.ts` (3 tests): verifies pre-commit immutability, extra race cost non-double-counting, engineer additions, event skipping, and contingency financing separation from Operating Surplus.
  - `tests/unit/scenarios.test.ts` (3 tests): verifies 13+ presets, Best/Base/Worst directional monotonicity, and descending Tornado sensitivity ranking.
  - `tests/unit/engineEdgeCases.test.ts` (8 tests): verifies minor-unit rounding, zero revenue, negative opening cash (`0` day runway), event cancellation non-refundable sunk rules, multi-currency FX shocks, invalid input diagnostics, speculative funding exclusion, and counterfactual risk mitigation.
  - `tests/unit/montecarlo.test.ts` (3 tests): verifies `Mulberry32` PRNG bounds, bit-identical deterministic seed reproducibility, and `P10 <= P50 <= P90` quantile ordering.
  - `tests/unit/exports.test.ts` (7 tests): verifies RFC-4180 CSV escaping/CRLF, 6-sheet ExcelJS workbook with blue editable `Assumptions!B4`/`B5`/`B6` cells and live `=SUM`/`=SUMIF`/`=MIN`/`=ABS` formulas, and multi-page `%PDF-` dossier bytes.

## 3. Browser End-to-End & Responsive Layout Verification (Playwright)
- Command: `npx playwright test` (served over `vite preview` at `http://127.0.0.1:4173`)
- Result: **2 / 2 projects passed** (5.2s total):
  - `desktop` (1440×900 Chromium): navigates all 9 workspaces, verifies `-₹41,300` / `₹2,21,700` KPIs, expands KPI formula inspector, adjusts `#slider-sponsor-timing` to `-35` (confirming shortfall drops to `₹0`), tests Budget line creation & IndexedDB persistence across `page.reload()`, verifies Weekly/Monthly/Race-by-Race cash views, verifies Tornado & Monte Carlo charts, previews Risk mitigation in Decision Lab, downloads real `.xlsx`, `.pdf`, and `.csv` artifacts (>5 KB each), confirms zero horizontal overflow, and logs zero `console.error` or `pageerror` events.
  - `mobile` (390×844 Pixel 7 Chromium): verifies mobile viewport rendering, KPI visibility, zero horizontal overflow (`<= 4px`), and zero console/runtime errors.

## 4. Independent Multi-Agent Review Cycle
- **DeepSeek (`opencode/deepseek-v4.1-flash-free`) Quantitative Financial Audit**: identified extra-race double-counting, financing vs operating profit separation, defaulted received-cash retention, FX-normalized primary sponsor selection, and Excel `Assumptions!B4` minimum-cash formula gaps — all fixed and regression-verified.
- **Antigravity (`gemini-4-hydrogen`) Product & Reliability Review**: identified base-currency conversion on reporting switch, IndexedDB unload flushing, calendar round numbering on reorder, Monte Carlo config sync on plan switch, and case-study trough narrative precision — all fixed and regression-verified.
- **GPT-6.2 Sol (`low`) UI/UX Architecture & Editorial Overhaul**: redesigned the visual system after `INVISE` (`#111114` ink, `#17171c` panels, `#f3f2ee` warm paper, `#ff3d1f` signal red, `Syne` display typography), prioritized liquidity KPIs first, implemented 44px precision sliders, modal `<dialog>` mobile navigation, and shaded `[P10, P90]` Monte Carlo fan bands.
