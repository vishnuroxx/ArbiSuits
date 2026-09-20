import { getPortfolioHistory } from "../api";
import { holdingsFingerprint, type Holding } from "./domain";
import { loadCached, type LoadOptions } from "./loadCached";
import { isPriceHistory, type PriceHistory } from "./priceHistory";

export const PORTFOLIO_CACHE_KEY = "arbisuits.portfolioHistory.v1";

export interface LoadPortfolioHistoryOptions extends LoadOptions {
  fetchHistory?: () => Promise<PriceHistory>;
}

/**
 * Delivers the portfolio's total value over time to `onData`, from the browser cache when possible.
 *
 * The cache remembers which holdings it was computed for, so adding, removing or resizing a holding
 * fetches a fresh history instead of reusing the old line. See loadCached.
 *
 * @param holdings The shares held per ticker.
 * @param onData Called once with cached data, once with fresh data, or both.
 * @param options Overrides for the fetcher, storage, and clock.
 * @throws The fetch error, only when there was no cached data to show.
 */
export function loadPortfolioHistory(
  holdings: Holding[],
  onData: (history: PriceHistory) => void,
  options: LoadPortfolioHistoryOptions = {},
): Promise<void> {
  const { fetchHistory = () => getPortfolioHistory(holdings), ...loadOptions } = options;
  const source = {
    key: PORTFOLIO_CACHE_KEY,
    isValid: isPriceHistory,
    fetch: fetchHistory,
    fingerprint: holdingsFingerprint(holdings),
  };
  return loadCached(source, onData, loadOptions);
}
