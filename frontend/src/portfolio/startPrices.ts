/** One ticker's prices for the portfolio's start date. A null startPrice means it did not trade near that date. */
export interface StartPrice {
  /** The trading day the start price is from: the first one on or after the start date. */
  startDate: string | null;
  startPrice: number | null;
  latestDate: string;
  latestPrice: number;
}

/** Prices by ticker. A null entry is a ticker Yahoo has no data for. */
export type StartPrices = Record<string, StartPrice | null>;

export const START_PRICES_CACHE_KEY = "arbisuits.startPrices.v1";

const isFiniteNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

function isStartPrice(value: unknown): value is StartPrice {
  if (typeof value !== "object" || value === null) return false;
  const price = value as Record<string, unknown>;
  return (
    (price.startDate === null || typeof price.startDate === "string") &&
    (price.startPrice === null || isFiniteNumber(price.startPrice)) &&
    typeof price.latestDate === "string" &&
    isFiniteNumber(price.latestPrice)
  );
}

/** Returns whether a value has the StartPrices shape, so bad backend or cached data is never used. */
export function isStartPrices(value: unknown): value is StartPrices {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((price) => price === null || isStartPrice(price));
}

/** Returns a string that identifies what a set of start prices was fetched for: which tickers, and which date. */
export function startPricesFingerprint(tickers: string[], date: string): string {
  return JSON.stringify({ tickers: [...tickers].sort(), date });
}
