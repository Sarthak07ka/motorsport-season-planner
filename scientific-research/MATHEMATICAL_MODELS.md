# Mathematical Models Implemented in `src/engine/`

All monetary computations execute in integer minor currency units (`paise`, `pence`, `cents`) using deterministic half-up integer rounding in pure TypeScript (`src/engine/`).

## 1. Date-Aware Cash-Flow vs. Accrual Reconciliation (`cashflow.ts`, `ledger.ts`)

For opening cash $B_0$ (`openingCashMinor`), daily inflows $I_t$ (excluding emergency bridge financing from P&L), and daily outflows $O_t$ classified into `opex` vs. `capex`:

$$B_t = B_0 + \sum_{\tau \le t} (I_\tau - O_\tau)$$

$$\text{MinCash} = \min_{t} B_t, \qquad \text{PeakFundingGap} = \max(0, -\text{MinCash})$$

$$\text{Season Operating Profit} = \sum_{\tau} I^{\text{operating}}_{\tau} - \sum_{\tau} O^{\text{opex}}_{\tau}$$

A **Profitable Liquidity Crisis** occurs whenever $\text{Season Operating Profit} > 0$ and $\text{ClosingCash} > 0$ simultaneously with $\text{MinCash} < 0$.

## 2. Iman-Conover Correlated Monte Carlo & Gullwing Claims (`montecarlo.ts`)

1. Across $N \in [100, 3000]$ scenarios using Mulberry32 seeded PRNG, we induce a $4 \times 4$ rank-correlation structure $R$ across `[Crash Environment, Travel Drift, Sponsor Delay Z, Tyre Drift]` using Cholesky decomposition $R = L L^T$ and stratified LHS inverse-normal scores (`normInv` via Acklam approximation).
2. For each active race weekend $e$ with crash risk multiplier $m_e$, accident severity $S_{e,k}$ is paid immediately at $t_e$. When `enableInsurancePolicy` is enabled (`SRC-09`), parts and labour are split by `partsSharePct`, eligible labour is capped at `labourCapPctOfParts` (50% default) of parts, capped by `sumInsuredMinor`, and net of per-claim `excessMinor`:

$$\text{Reimbursement} = \max\!\left(0,\; \min\!\left(U_{\text{sum}},\; P + \min(L, r_{\text{cap}} P)\right) - E_{\text{excess}}\right)$$

Reimbursement arrives at $t_e + \Delta_{\text{lag}}$ (default 35 days), capturing genuine working-capital cash-flow strain between outlay and payout.

## 3. Coherent Risk (`CVaR95`), Wilson 95% CI, and Spearman Attribution (`montecarlo.ts`)

Let $G^{(s)} = \max(0, -\text{MinCash}^{(s)})$ be the simulated Peak Funding Gap:

$$\text{VaR}_{0.95}(G) = G_{(\lfloor 0.95 N \rfloor)}, \qquad \text{CVaR}_{0.95}(G) = \frac{1}{|T|} \sum_{s : G^{(s)} \ge \text{VaR}_{0.95}(G)} G^{(s)} \ge \text{VaR}_{0.95}(G)$$

Insolvency probability $\hat{p} = \frac{k}{N}$ carries exact 95% Wilson score confidence bounds ($z = 1.959964$) so small-$N$ estimates never hide statistical uncertainty.

## 4. Sponsor Concentration (`ledger.ts`, `risk.ts`)

Counterparty funding shares $s_i \in [0, 100]$ yield Rhoades (1993) $\text{HHI} = \sum_i s_i^2 \in [0, 10000]$. Single-sponsor share $> 35\%$ or $\text{HHI} \ge 2500$ triggers automated risk alerts and counterfactual cash-acceleration testing.

## 5. Exact Bertsimas-Sim (2004) Robust MILP Calendar Optimiser (`optimizer.ts`)

Given binary event inclusion $x_e \in \{0, 1\}$, championship utility $v_e$, nominal direct cost $c_e$, shock deviation $d_e = \text{round}(c_e \cdot \delta)$, budget envelope $B^{\text{avail}}$, and uncertainty budget $\Gamma \in [0, |E|]$:

$$\max_{x \in \{0,1\}^{|E|}} \sum_{e \in E} v_e x_e - \epsilon \sum_{e \in E} c_e x_e$$

subject to $x_e = 1 \; \forall e \in E^{\text{mandatory}}$, $\sum_{e \in E^{\text{test}}} x_e \ge T_{\min}$, and:

$$\sum_{e \in E} c_e x_e + \max_{S \subseteq E, |S| \le \lfloor \Gamma \rfloor,\; u \in E \setminus S} \left( \sum_{e \in S} d_e x_e + (\Gamma - \lfloor \Gamma \rfloor) d_u x_u \right) \le B^{\text{avail}}$$

Solved to exact global optimality via branch-and-bound pruning on minor-unit integer cash constraints.
