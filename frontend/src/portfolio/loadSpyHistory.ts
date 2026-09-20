import { getSpyHistory } from "../api";
import { loadCached, type LoadOptions } from "./loadCached";
import { isPriceHistory, type PriceHistory } from "./priceHistory";

/** Kept as it was before the cache was generalised, so returning visitors keep their saved S&P 500 data. */
export const SPY_CACHE_KEY = "arbisuits.spyHistory.v1";

export interface LoadSpyHistoryOptions extends LoadOptions {
  fetchHistory?: () => Promise<PriceHistory>;
}

/**
 * Delivers the S&P 500's points to `onData`, from the browser cache when possible. See loadCached.
 *
 * @param onData Called once with cached data, once with fresh data, or both.
 * @param options Overrides for the fetcher, storage, and clock.
 * @throws The fetch error, only when there was no cached data to show.
 */
export function loadSpyHistory(onData: (history: PriceHistory) => void, options: LoadSpyHistoryOptions = {}): Promise<void> {
  const { fetchHistory = getSpyHistory, ...loadOptions } = options;
  return loadCached({ key: SPY_CACHE_KEY, isValid: isPriceHistory, fetch: fetchHistory }, onData, loadOptions);
}
