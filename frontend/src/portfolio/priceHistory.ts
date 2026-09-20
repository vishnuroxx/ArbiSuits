/**
 * The points of a graph: one value per date, oldest first, with dates as YYYY-MM-DD.
 *
 * For a price series `closes` are closing prices. For a portfolio they are the portfolio's total value
 * on that date. Every graph on the page, and its browser cache, works with this one shape.
 */
export interface PriceHistory {
  dates: string[];
  closes: number[];
}

/**
 * Returns whether a value can be used as a PriceHistory: non-empty, equal-length arrays of date strings
 * and finite numbers.
 *
 * @param value Anything, typically parsed JSON from the backend or from browser storage.
 * @returns True if the value has the PriceHistory shape.
 */
export function isPriceHistory(value: unknown): value is PriceHistory {
  if (typeof value !== "object" || value === null) return false;
  const { dates, closes } = value as Record<string, unknown>;
  return (
    Array.isArray(dates) &&
    Array.isArray(closes) &&
    dates.length > 0 &&
    dates.length === closes.length &&
    dates.every((date) => typeof date === "string") &&
    closes.every((close) => typeof close === "number" && Number.isFinite(close))
  );
}
