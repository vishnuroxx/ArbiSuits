import { browserStorage, isFresh, readCache, writeCache, type CacheSlot, type CacheStorage } from "./cache";

/** Everything that makes one piece of cached data different from another: where it lives and how to fetch it. */
export interface CachedSource<T> extends CacheSlot<T> {
  fetch: () => Promise<T>;
}

export interface LoadOptions {
  /** Where to cache. Pass null to disable caching. Defaults to the browser's localStorage. */
  storage?: CacheStorage | null;
  now?: () => number;
}

/**
 * Delivers data to `onData`, using the browser cache when it can.
 *
 * A fresh cache is delivered with no network request. A stale cache is delivered immediately, then
 * replaced by a refreshed copy when the request succeeds. With no cache, it just fetches. If the
 * request fails while cached data is already on screen, the cached data stays.
 *
 * @param source The cache slot and the fetcher.
 * @param onData Called once with cached data, once with fresh data, or both.
 * @param options Overrides for storage and the clock.
 * @throws The fetch error, only when there was no cached data to show.
 */
export async function loadCached<T>(
  source: CachedSource<T>,
  onData: (data: T) => void,
  options: LoadOptions = {},
): Promise<void> {
  const { storage = browserStorage(), now = Date.now } = options;

  const cached = storage ? readCache(storage, source) : null;
  if (cached) {
    onData(cached.data);
    if (isFresh(cached, now())) return;
  }

  try {
    const data = await source.fetch();
    if (storage) writeCache(storage, source, data, now());
    onData(data);
  } catch (error) {
    if (!cached) throw error;
  }
}
