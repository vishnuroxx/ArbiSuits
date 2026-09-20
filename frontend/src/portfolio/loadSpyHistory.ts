import { getSpyHistory } from "../api";
import { browserStorage, isFresh, readSpyCache, writeSpyCache, type CacheStorage } from "./spyCache";
import type { PriceHistory } from "./spyChart";

export interface LoadSpyHistoryOptions {
  fetchHistory?: () => Promise<PriceHistory>;
  /** Where to cache. Pass null to disable caching. Defaults to the browser's localStorage. */
  storage?: CacheStorage | null;
  now?: () => number;
}

/**
 * Delivers SPY history to `onData`, using the browser cache when it can.
 *
 * A fresh cache is delivered with no network request. A stale cache is delivered immediately, then
 * replaced by a refreshed copy when the request succeeds. With no cache, it just fetches. If the
 * request fails while cached data is already on screen, the cached data stays.
 *
 * @param onData Called once with cached data, once with fresh data, or both.
 * @param options Overrides for the fetcher, storage, and clock.
 * @throws The fetch error, only when there was no cached data to show.
 */
export async function loadSpyHistory(
  onData: (history: PriceHistory) => void,
  options: LoadSpyHistoryOptions = {},
): Promise<void> {
  const { fetchHistory = getSpyHistory, storage = browserStorage(), now = Date.now } = options;

  const cached = storage ? readSpyCache(storage) : null;
  if (cached) {
    onData(cached.history);
    if (isFresh(cached, now())) return;
  }

  try {
    const history = await fetchHistory();
    if (storage) writeSpyCache(storage, history, now());
    onData(history);
  } catch (error) {
    if (!cached) throw error;
  }
}
