import type { CurrencyCode, StandardExpenseCategory, FundingSourceType } from './types';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; code: CurrencyCode; name: string; locale: string; minorPerMajor: number }
> = {
  INR: { symbol: '₹', code: 'INR', name: 'Indian Rupee', locale: 'en-IN', minorPerMajor: 100 },
  GBP: { symbol: '£', code: 'GBP', name: 'British Pound', locale: 'en-GB', minorPerMajor: 100 },
  EUR: { symbol: '€', code: 'EUR', name: 'Euro', locale: 'en-IE', minorPerMajor: 100 },
  USD: { symbol: '$', code: 'USD', name: 'US Dollar', locale: 'en-US', minorPerMajor: 100 }
};

/**
 * Reference mid-market FX matrix (late December 2026 estimates, documented in Source Registry).
 * Base currency INR rates: 1 USD = 92.90 INR, 1 GBP = 118.85 INR, 1 EUR = 99.42 INR.
 */
export const DEFAULT_INR_TO_BASE_RATES: Record<CurrencyCode, number> = {
  INR: 1,
  USD: 92.9,
  GBP: 118.85,
  EUR: 99.42
};

export function buildFxRatesForBase(base: CurrencyCode): Record<CurrencyCode, number> {
  const baseInInr = DEFAULT_INR_TO_BASE_RATES[base];
  return {
    INR: Number((1 / baseInInr).toFixed(6)),
    USD: Number((DEFAULT_INR_TO_BASE_RATES.USD / baseInInr).toFixed(6)),
    GBP: Number((DEFAULT_INR_TO_BASE_RATES.GBP / baseInInr).toFixed(6)),
    EUR: Number((DEFAULT_INR_TO_BASE_RATES.EUR / baseInInr).toFixed(6))
  };
}

/**
 * Convert major currency float/integer input safely to integer minor units (e.g. paise/pence/cents).
 */
export function toMinor(majorAmount: number): number {
  if (!Number.isFinite(majorAmount)) return 0;
  return Math.round(majorAmount * 100);
}

/**
 * Convert integer minor units to major currency number for display or external spreadsheet formulas.
 */
export function toMajor(minorAmount: number): number {
  return Math.round(minorAmount) / 100;
}

/**
 * Deterministic integer half-up scaling: multiply integer minor units by a percentage (e.g. 115 -> 1.15x).
 */
export function scaleMinorByPct(amountMinor: number, pct: number): number {
  if (!Number.isFinite(amountMinor) || !Number.isFinite(pct)) return 0;
  const sign = amountMinor < 0 ? -1 : 1;
  const abs = Math.abs(Math.round(amountMinor));
  const scaled = Math.round((abs * pct) / 100);
  return sign * scaled;
}

/**
 * Convert integer minor units from one currency to base currency minor units using integer rounding.
 * Applies optional FX shock % ONLY when fromCurrency !== baseCurrency.
 */
export function convertMinorToBase(
  amountMinor: number,
  fromCurrency: CurrencyCode,
  baseCurrency: CurrencyCode,
  fxRatesToBase: Record<CurrencyCode, number>,
  fxShockPct = 0
): number {
  if (!Number.isFinite(amountMinor)) return 0;
  const rounded = Math.round(amountMinor);
  if (fromCurrency === baseCurrency) {
    return rounded;
  }
  const rate = fxRatesToBase[fromCurrency];
  if (!Number.isFinite(rate) || rate <= 0) {
    return rounded;
  }
  const shockedRate = rate * (1 + fxShockPct / 100);
  return Math.round(rounded * Math.max(0.01, shockedRate));
}

export function formatMoney(
  minorAmount: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; decimals?: number; showSign?: boolean }
): string {
  const meta = CURRENCY_META[currency];
  const major = toMajor(minorAmount);
  const absMajor = Math.abs(major);
  const sign = minorAmount < 0 ? '-' : options?.showSign && minorAmount > 0 ? '+' : '';

  if (options?.compact) {
    if (currency === 'INR') {
      if (absMajor >= 10_000_000) {
        return `${sign}${meta.symbol}${(absMajor / 10_000_000).toFixed(2)} Cr`;
      }
      if (absMajor >= 100_000) {
        return `${sign}${meta.symbol}${(absMajor / 100_000).toFixed(2)} L`;
      }
      if (absMajor >= 1_000) {
        return `${sign}${meta.symbol}${(absMajor / 1_000).toFixed(1)}k`;
      }
    } else {
      if (absMajor >= 1_000_000) {
        return `${sign}${meta.symbol}${(absMajor / 1_000_000).toFixed(2)}M`;
      }
      if (absMajor >= 1_000) {
        return `${sign}${meta.symbol}${(absMajor / 1_000).toFixed(1)}k`;
      }
    }
  }

  const decimals = options?.decimals ?? (absMajor % 1 === 0 ? 0 : 2);
  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(absMajor);

  return `${sign}${meta.symbol}${formatted}`;
}

export const EXPENSE_CATEGORY_LABELS: Record<StandardExpenseCategory, string> = {
  championship_registration: 'Championship Registration',
  race_entry_fees: 'Race Entry Fees',
  car_acquisition_leasing: 'Car Acquisition / Leasing',
  tyres: 'Tyres',
  fuel: 'Fuel',
  spare_parts: 'Spare Parts',
  maintenance: 'Maintenance',
  accident_damage: 'Accident Damage',
  engineering: 'Engineering',
  mechanics: 'Mechanics',
  driver_expenses: 'Driver Expenses',
  travel: 'Travel',
  accommodation: 'Accommodation',
  freight: 'Freight & Logistics',
  insurance: 'Insurance',
  testing: 'Testing & Track Hire',
  marketing: 'Marketing & Livery',
  administration: 'Administration',
  contingency_reserves: 'Contingency Reserves',
  custom: 'Custom Category'
};

export const FUNDING_TYPE_LABELS: Record<FundingSourceType, string> = {
  sponsorship: 'Sponsorship Agreement',
  driver_contribution: 'Driver Contribution',
  investor_funding: 'Investor Funding',
  prize_money: 'Prize Money',
  merchandise: 'Merchandise Revenue',
  hospitality: 'Hospitality Revenue',
  other_commercial: 'Other Commercial Income'
};
