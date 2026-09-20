import type { PriceHistory } from "./spyChart";

const CACHE_KEY = "arbisuits.spyHistory.v1";

/** How long cached SPY history counts as fresh. Daily closes change at most once per trading day. */
export const SPY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** The part of the Web Storage API the cache uses, so tests can supply a fake. */
export type CacheStorage = Pick<Storage, "getItem" | "setItem">;

export interface SpyCacheEntry {
  savedAt: number;
  history: PriceHistory;
}

/** Returns the browser's localStorage, or null when it is missing or blocked (private mode, site data off). */
export function browserStorage(): CacheStorage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}


/**
 * Checks if the price history data is valid
 * @param value 
 * @returns 
 */
function isPriceHistory(value: unknown): value is PriceHistory {
  if (typeof value !== "object" || value === null) return false;
  const { dates, closes } = value as Record<string, unknown>;
  return (
    Array.isArray(dates) &&
    Array.isArray(closes) &&
    dates.length > 0 &&
    dates.length === closes.length &&
    dates.every((date) => typeof date === "string") &&
    closes.every((close) => typeof close === "number" && Number.isFinite(close))
  );
}

/** Returns the saved SPY history, or null if nothing usable is stored (missing, corrupt, or wrong shape). */
export function readSpyCache(storage: CacheStorage): SpyCacheEntry | null {
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { savedAt, history } = parsed as Record<string, unknown>;
    if (typeof savedAt !== "number" || !Number.isFinite(savedAt) || !isPriceHistory(history)) return null;
    return { savedAt, history };
  } catch {
    return null;
  }
}

/** Saves SPY history with the time it was saved. Skips invalid data and never throws (storage may be full). */
export function writeSpyCache(storage: CacheStorage, history: PriceHistory, now: number): void {
  if (!isPriceHistory(history)) return;
  try {
    const entry: SpyCacheEntry = { savedAt: now, history };
    storage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Storage is full or blocked; the next visit will simply fetch again.
  }
}

/** Returns whether an entry is younger than the TTL. An entry saved in the future (clock change) is not fresh. */
export function isFresh(entry: SpyCacheEntry, now: number, ttlMs: number = SPY_CACHE_TTL_MS): boolean {
  const age = now - entry.savedAt;
  return age >= 0 && age < ttlMs;
}
