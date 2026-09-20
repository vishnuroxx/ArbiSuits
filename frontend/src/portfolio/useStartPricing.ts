import { useEffect, useMemo, useRef, useState } from "react";
import { loadStartPrices } from "./loadStartPrices";
import type { PricingState } from "./pricing";
import { startPricesFingerprint, type StartPrices } from "./startPrices";
import { useStartDate, useTickersKey } from "./store";

/** How long to wait after the start date or the tickers stop changing before asking for prices. */
export const PRICING_DEBOUNCE_MS = 400;

interface Loaded {
  /** What the prices were loaded for, so a result for an old date is never shown for a new one. */
  key: string;
  prices: StartPrices | null;
}

/**
 * Returns where the start-date prices stand for the current holdings and start date.
 *
 * With the start date at today there is nothing to load. Otherwise prices come from the cache or the
 * backend. The first request goes out at once. Later ones (another date, another holding) wait for
 * things to settle, so scrolling through dates does not send a request for each.
 */
export function useStartPricing(): PricingState {
  const startDate = useStartDate();
  const tickersKey = useTickersKey();
  const tickers = useMemo(() => JSON.parse(tickersKey) as string[], [tickersKey]);
  const requestKey = startDate !== null && tickers.length > 0 ? startPricesFingerprint(tickers, startDate) : null;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const isFirstRequest = useRef(true);

  useEffect(() => {
    if (requestKey === null || startDate === null) return;
    let cancelled = false;
    const request = () =>
      loadStartPrices(tickers, startDate, (prices) => {
        if (!cancelled) setLoaded({ key: requestKey, prices });
      }).catch(() => {
        if (!cancelled) setLoaded({ key: requestKey, prices: null });
      });

    const delay = isFirstRequest.current ? 0 : PRICING_DEBOUNCE_MS;
    isFirstRequest.current = false;
    const timer = delay > 0 ? setTimeout(request, delay) : undefined;
    if (timer === undefined) request();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [requestKey, tickers, startDate]);

  if (requestKey === null || startDate === null) return { kind: "today" };
  if (loaded?.key !== requestKey) return { kind: "loading" };
  return loaded.prices ? { kind: "ready", prices: loaded.prices, date: startDate } : { kind: "failed" };
}
