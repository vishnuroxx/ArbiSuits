import type { Security } from "./domain";
import type { StartPrices } from "./startPrices";

/** Where the start-date prices stand. */
export type PricingState =
  /** The start date is today, so there is nothing to compare against yet. */
  | { kind: "today" }
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "ready"; prices: StartPrices; date: string };

export interface ProfitLoss {
  amount: number;
  percent: number;
}

/** What one security's card shows for the start date. A null is "not available", with `note` saying why. */
export interface SecurityView {
  /** The price on the start date. */
  entryPrice: number | null;
  /** The trading day `entryPrice` is from, which is the first one on or after the start date. */
  entryDate: string | null;
  gainLoss: ProfitLoss | null;
  note: string | null;
}

const unavailable = (note: string): SecurityView => ({ entryPrice: null, entryDate: null, gainLoss: null, note });

/**
 * Returns what a security's card shows: its price on the start date and its profit or loss since then.
 *
 * Profit or loss is (current price - start price) x quantity. The current price is the live quote when
 * there is one, otherwise the latest close. With the start date at today nothing has moved, so it is zero.
 * A security that has no price around the start date (it was not listed yet, or the ticker is unknown)
 * shows nothing rather than a made-up number.
 *
 * @param security The holding.
 * @param pricing Where the start-date prices stand.
 */
export function viewOf(security: Security, pricing: PricingState): SecurityView {
  const latest = pricing.kind === "ready" ? pricing.prices[security.ticker.toUpperCase()]?.latestPrice : undefined;
  const currentPrice = security.livePrice ?? latest ?? null;

  switch (pricing.kind) {
    case "today":
      return {
        entryPrice: currentPrice,
        entryDate: null,
        gainLoss: currentPrice === null ? null : { amount: 0, percent: 0 },
        note: currentPrice === null ? "No price yet. Refresh it to see this holding's value." : null,
      };
    case "loading":
      return unavailable("Loading prices…");
    case "failed":
      return unavailable("Couldn't load prices for this date.");
    case "ready":
      return readyView(security, pricing.prices, pricing.date, currentPrice);
  }
}

function readyView(security: Security, prices: StartPrices, date: string, currentPrice: number | null): SecurityView {
  const price = prices[security.ticker.toUpperCase()];
  if (!price) return unavailable("No price data for this ticker.");
  if (price.startPrice === null || currentPrice === null) {
    return unavailable(`No price around ${date}. It may not have been listed yet.`);
  }
  const amount = (currentPrice - price.startPrice) * security.quantity;
  return {
    entryPrice: price.startPrice,
    entryDate: price.startDate,
    gainLoss: { amount, percent: currentPrice / price.startPrice - 1 },
    note: null,
  };
}
