import { browserStorage, isFresh, readGraphCache, writeGraphCache, type CacheStorage } from "./graphCache";
import type { PriceHistory } from "./priceHistory";

/** Everything that makes one graph's data different from another's. */
export interface GraphSource {
  /** The localStorage key this graph's data is cached under. */
  key: string;
  fetchHistory: () => Promise<PriceHistory>;
  /** What the data depends on (such as the holdings behind a portfolio line). Cached data saved for another one is ignored. */
  fingerprint?: string;
}

export interface LoadGraphOptions {
  /** Where to cache. Pass null to disable caching. Defaults to the browser's localStorage. */
  storage?: CacheStorage | null;
  now?: () => number;
}

/**
 * Delivers a graph's points to `onData`, using the browser cache when it can.
 *
 * A fresh cache is delivered with no network request. A stale cache is delivered immediately, then
 * replaced by a refreshed copy when the request succeeds. With no cache, it just fetches. If the
 * request fails while cached data is already on screen, the cached data stays.
 *
 * @param source The graph's cache key, fetcher, and fingerprint.
 * @param onData Called once with cached data, once with fresh data, or both.
 * @param options Overrides for storage and the clock.
 * @throws The fetch error, only when there was no cached data to show.
 */
export async function loadGraphHistory(
  source: GraphSource,
  onData: (history: PriceHistory) => void,
  options: LoadGraphOptions = {},
): Promise<void> {
  const { key, fetchHistory, fingerprint = "" } = source;
  const { storage = browserStorage(), now = Date.now } = options;

  const cached = storage ? readGraphCache(storage, key, fingerprint) : null;
  if (cached) {
    onData(cached.history);
    if (isFresh(cached, now())) return;
  }

  try {
    const history = await fetchHistory();
    if (storage) writeGraphCache(storage, key, history, now(), fingerprint);
    onData(history);
  } catch (error) {
    if (!cached) throw error;
  }
}
