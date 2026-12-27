import type { CurrencyCode, SeasonPlan } from '../engine/types';

const DB_NAME = 'motorsport_season_planner_v1';
const DB_VERSION = 1;
const PLANS_STORE = 'plans';
const META_STORE = 'meta';
const ACTIVE_PLAN_META_KEY = 'activePlanId';

const LS_PLANS_KEY = 'motorsport_season_planner_v1:plans';
const LS_ACTIVE_PLAN_KEY = 'motorsport_season_planner_v1:activePlanId';

const VALID_CURRENCIES: ReadonlySet<string> = new Set<CurrencyCode>(['INR', 'GBP', 'EUR', 'USD']);
const VALID_TEMPLATE_BADGES: ReadonlySet<SeasonPlan['templateBadge']> = new Set([
  'ILLUSTRATIVE CASE STUDY',
  'SOURCED BENCHMARK TEMPLATE',
  'CUSTOM USER PLAN'
]);

// In-memory fallback when neither IndexedDB nor localStorage is available (e.g., Node/Vitest).
const memoryPlans = new Map<string, SeasonPlan>();
let memoryActivePlanId: string | null = null;

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
}

function hasLocalStorage(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null;
  } catch {
    return false;
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PLANS_STORE)) {
        db.createObjectStore(PLANS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

function sortPlansByUpdatedAt(plans: SeasonPlan[]): SeasonPlan[] {
  return [...plans].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
}

function readFallbackPlans(): SeasonPlan[] {
  if (hasLocalStorage()) {
    try {
      const raw = localStorage.getItem(LS_PLANS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? sortPlansByUpdatedAt(parsed as SeasonPlan[]) : [];
    } catch {
      return sortPlansByUpdatedAt(Array.from(memoryPlans.values()));
    }
  }
  return sortPlansByUpdatedAt(Array.from(memoryPlans.values()));
}

function writeFallbackPlans(plans: SeasonPlan[]): void {
  memoryPlans.clear();
  for (const plan of plans) {
    memoryPlans.set(plan.id, plan);
  }
  if (hasLocalStorage()) {
    try {
      localStorage.setItem(LS_PLANS_KEY, JSON.stringify(plans));
    } catch {
      // Ignore quota / security errors; memory fallback remains up to date.
    }
  }
}

function readFallbackActivePlanId(): string | null {
  if (hasLocalStorage()) {
    try {
      return localStorage.getItem(LS_ACTIVE_PLAN_KEY);
    } catch {
      return memoryActivePlanId;
    }
  }
  return memoryActivePlanId;
}

function writeFallbackActivePlanId(id: string): void {
  memoryActivePlanId = id;
  if (hasLocalStorage()) {
    try {
      localStorage.setItem(LS_ACTIVE_PLAN_KEY, id);
    } catch {
      // Ignore quota / security errors; memory fallback remains up to date.
    }
  }
}

export async function loadStoredPlans(): Promise<SeasonPlan[]> {
  if (hasIndexedDb()) {
    try {
      const db = await openDatabase();
      return await new Promise<SeasonPlan[]>((resolve, reject) => {
        const tx = db.transaction(PLANS_STORE, 'readonly');
        const store = tx.objectStore(PLANS_STORE);
        const req = store.getAll();
        req.onsuccess = () => {
          db.close();
          resolve(sortPlansByUpdatedAt((req.result as SeasonPlan[]) ?? []));
        };
        req.onerror = () => {
          db.close();
          reject(req.error ?? new Error('Failed to load plans from IndexedDB.'));
        };
      });
    } catch {
      return readFallbackPlans();
    }
  }
  return readFallbackPlans();
}

export async function savePlan(plan: SeasonPlan): Promise<void> {
  const stamped: SeasonPlan = {
    ...plan,
    updatedAt: plan.updatedAt || new Date().toISOString()
  };

  if (hasIndexedDb()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PLANS_STORE, 'readwrite');
        const store = tx.objectStore(PLANS_STORE);
        store.put(stamped);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Failed to save plan to IndexedDB.'));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error('IndexedDB transaction aborted while saving plan.'));
        };
      });
      return;
    } catch {
      // Fall through to localStorage/memory fallback.
    }
  }

  const existing = readFallbackPlans().filter((p) => p.id !== stamped.id);
  existing.push(stamped);
  writeFallbackPlans(existing);
}

export async function deleteStoredPlan(id: string): Promise<void> {
  if (hasIndexedDb()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(PLANS_STORE, 'readwrite');
        const store = tx.objectStore(PLANS_STORE);
        store.delete(id);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Failed to delete plan from IndexedDB.'));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error('IndexedDB transaction aborted while deleting plan.'));
        };
      });
      return;
    } catch {
      // Fall through to localStorage/memory fallback.
    }
  }

  const remaining = readFallbackPlans().filter((p) => p.id !== id);
  writeFallbackPlans(remaining);
}

export async function getActivePlanId(): Promise<string | null> {
  if (hasIndexedDb()) {
    try {
      const db = await openDatabase();
      return await new Promise<string | null>((resolve, reject) => {
        const tx = db.transaction(META_STORE, 'readonly');
        const store = tx.objectStore(META_STORE);
        const req = store.get(ACTIVE_PLAN_META_KEY);
        req.onsuccess = () => {
          db.close();
          const row = req.result as { key: string; value: string } | undefined;
          resolve(typeof row?.value === 'string' ? row.value : null);
        };
        req.onerror = () => {
          db.close();
          reject(req.error ?? new Error('Failed to read activePlanId from IndexedDB.'));
        };
      });
    } catch {
      return readFallbackActivePlanId();
    }
  }
  return readFallbackActivePlanId();
}

export async function setActivePlanId(id: string): Promise<void> {
  if (hasIndexedDb()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(META_STORE, 'readwrite');
        const store = tx.objectStore(META_STORE);
        store.put({ key: ACTIVE_PLAN_META_KEY, value: id });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error ?? new Error('Failed to store activePlanId in IndexedDB.'));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error ?? new Error('IndexedDB transaction aborted while saving activePlanId.'));
        };
      });
      return;
    } catch {
      // Fall through to localStorage/memory fallback.
    }
  }
  writeFallbackActivePlanId(id);
}

export function exportPlanJson(plan: SeasonPlan): string {
  return JSON.stringify(plan, null, 2);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseImportedPlanJson(
  jsonStr: string
): { ok: true; plan: SeasonPlan } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse input.'}`
    };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Imported JSON must be a plan object.' };
  }

  if (typeof parsed.id !== 'string' || parsed.id.trim().length === 0) {
    return { ok: false, error: 'Plan is missing a valid string "id".' };
  }
  if (typeof parsed.name !== 'string' || parsed.name.trim().length === 0) {
    return { ok: false, error: 'Plan is missing a valid string "name".' };
  }
  if (typeof parsed.baseCurrency !== 'string' || !VALID_CURRENCIES.has(parsed.baseCurrency)) {
    return {
      ok: false,
      error: 'Plan "baseCurrency" must be one of INR, GBP, EUR, or USD.'
    };
  }
  if (typeof parsed.seasonYear !== 'number' || !Number.isFinite(parsed.seasonYear)) {
    return { ok: false, error: 'Plan is missing a valid numeric "seasonYear".' };
  }
  if (!isPlainObject(parsed.fxRatesToBase)) {
    return { ok: false, error: 'Plan is missing a valid "fxRatesToBase" object.' };
  }
  for (const code of VALID_CURRENCIES) {
    const rate = parsed.fxRatesToBase[code];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
      return {
        ok: false,
        error: `Plan "fxRatesToBase.${code}" must be a positive finite number.`
      };
    }
  }
  if (!Array.isArray(parsed.events) || parsed.events.some((e) => !isPlainObject(e) || typeof e.id !== 'string' || typeof e.name !== 'string')) {
    return { ok: false, error: 'Plan "events" must be an array of valid event objects.' };
  }
  if (!Array.isArray(parsed.expenses) || parsed.expenses.some((e) => !isPlainObject(e) || typeof e.id !== 'string' || typeof e.amountMinor !== 'number')) {
    return { ok: false, error: 'Plan "expenses" must be an array of valid expense objects.' };
  }
  if (!Array.isArray(parsed.fundingSources) || parsed.fundingSources.some((f) => !isPlainObject(f) || typeof f.id !== 'string' || typeof f.contractedAmountMinor !== 'number')) {
    return { ok: false, error: 'Plan "fundingSources" must be an array of valid funding objects.' };
  }
  if (!isPlainObject(parsed.assumptions)) {
    return { ok: false, error: 'Plan is missing a valid "assumptions" object.' };
  }
  if (
    typeof parsed.assumptions.openingCashMinor !== 'number' ||
    !Number.isFinite(parsed.assumptions.openingCashMinor)
  ) {
    return { ok: false, error: 'Plan "assumptions.openingCashMinor" must be a finite number.' };
  }
  if (
    typeof parsed.assumptions.asOfDate !== 'string' ||
    parsed.assumptions.asOfDate.trim().length === 0
  ) {
    return { ok: false, error: 'Plan "assumptions.asOfDate" must be a non-empty YYYY-MM-DD string.' };
  }

  const badge =
    typeof parsed.templateBadge === 'string' &&
    VALID_TEMPLATE_BADGES.has(parsed.templateBadge as SeasonPlan['templateBadge'])
      ? (parsed.templateBadge as SeasonPlan['templateBadge'])
      : 'CUSTOM USER PLAN';

  const normalized: SeasonPlan = {
    ...(parsed as unknown as SeasonPlan),
    description: typeof parsed.description === 'string' ? parsed.description : '',
    championshipName: typeof parsed.championshipName === 'string' ? parsed.championshipName : '',
    categoryTier: typeof parsed.categoryTier === 'string' ? parsed.categoryTier : 'Custom',
    fxLastUpdated:
      typeof parsed.fxLastUpdated === 'string' ? parsed.fxLastUpdated : new Date().toISOString().slice(0, 10),
    templateBadge: badge,
    customCategories: Array.isArray(parsed.customCategories)
      ? parsed.customCategories.filter((c): c is string => typeof c === 'string')
      : [],
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
  };

  return { ok: true, plan: normalized };
}
