import { isPriceHistory, type PriceHistory } from "./priceHistory";

/** How long cached graph data counts as fresh. Daily closes change at most once per trading day. */
export const GRAPH_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** The part of the Web Storage API the cache uses, so tests can supply a fake. */
export type CacheStorage = Pick<Storage, "getItem" | "setItem">;

export interface GraphCacheEntry {
  savedAt: number;
  history: PriceHistory;
  /**
   * What the history was computed for, such as the holdings behind a portfolio line. Data saved for a
   * different fingerprint is ignored. It is "" for a graph that depends on nothing (the S&P 500).
   */
  fingerprint: string;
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
 * Returns the graph data saved under `key`, or null if nothing usable is stored: missing, corrupt, the
 * wrong shape, or saved for a different fingerprint.
 *
 * @param storage Where the cache lives.
 * @param key The graph's storage key.
 * @param fingerprint What the caller needs the data to have been computed for.
 */
export function readGraphCache(storage: CacheStorage, key: string, fingerprint = ""): GraphCacheEntry | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { savedAt, history, fingerprint: saved = "" } = parsed as Record<string, unknown>;
    if (typeof savedAt !== "number" || !Number.isFinite(savedAt) || !isPriceHistory(history)) return null;
    if (saved !== fingerprint) return null;
    return { savedAt, history, fingerprint };
  } catch {
    return null;
  }
}

/**
 * Saves graph data under `key` with the time it was saved. Skips invalid data and never throws (storage
 * may be full).
 *
 * @param storage Where the cache lives.
 * @param key The graph's storage key.
 * @param history The points to save.
 * @param now The current time in milliseconds.
 * @param fingerprint What the history was computed for.
 */
export function writeGraphCache(
  storage: CacheStorage,
  key: string,
  history: PriceHistory,
  now: number,
  fingerprint = "",
): void {
  if (!isPriceHistory(history)) return;
  try {
    const entry: GraphCacheEntry = { savedAt: now, history, fingerprint };
    storage.setItem(key, JSON.stringify(entry));
  } catch {
    // Storage is full or blocked; the next visit will simply fetch again.
  }
}

/** Returns whether an entry is younger than the TTL. An entry saved in the future (clock change) is not fresh. */
export function isFresh(entry: GraphCacheEntry, now: number, ttlMs: number = GRAPH_CACHE_TTL_MS): boolean {
  const age = now - entry.savedAt;
  return age >= 0 && age < ttlMs;
}
