import { getStartPrices } from "../api";
import { loadCached, type LoadOptions } from "./loadCached";
import { isStartPrices, START_PRICES_CACHE_KEY, startPricesFingerprint, type StartPrices } from "./startPrices";

export interface LoadStartPricesOptions extends LoadOptions {
  fetchPrices?: () => Promise<StartPrices>;
}

/**
 * Delivers each ticker's price on the start date, and its latest price, to `onData`, from the browser
 * cache when possible.
 *
 * The cache remembers which tickers and which date it was fetched for, so changing the start date or
 * the holdings never shows numbers for the old ones. See loadCached.
 *
 * @param tickers The tickers to price.
 * @param date The portfolio's start date, as YYYY-MM-DD.
 * @param onData Called once with cached data, once with fresh data, or both.
 * @param options Overrides for the fetcher, storage, and clock.
 * @throws The fetch error, only when there was no cached data to show.
 */
export function loadStartPrices(
  tickers: string[],
  date: string,
  onData: (prices: StartPrices) => void,
  options: LoadStartPricesOptions = {},
): Promise<void> {
  const { fetchPrices = () => getStartPrices(tickers, date), ...loadOptions } = options;
  const source = {
    key: START_PRICES_CACHE_KEY,
    isValid: isStartPrices,
    fetch: fetchPrices,
    fingerprint: startPricesFingerprint(tickers, date),
  };
  return loadCached(source, onData, loadOptions);
}
