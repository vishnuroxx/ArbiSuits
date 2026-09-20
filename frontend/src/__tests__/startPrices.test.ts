import { describe, expect, it } from "vitest";
import { isStartPrices, startPricesFingerprint } from "../portfolio/startPrices";

const APPLE = { startDate: "2024-03-18", startPrice: 173.72, latestDate: "2026-09-18", latestPrice: 336.13 };

describe("isStartPrices", () => {
  it("accepts prices by ticker", () => {
    expect(isStartPrices({ AAPL: APPLE, TSLA: { ...APPLE, startPrice: 173.8 } })).toBe(true);
  });

  it("accepts a null entry, for a ticker Yahoo has no data for", () => {
    expect(isStartPrices({ AAPL: APPLE, ZZZZ: null })).toBe(true);
  });

  it("accepts a null start price, for a ticker that did not trade near the date", () => {
    expect(isStartPrices({ RIVN: { startDate: null, startPrice: null, latestDate: "2026-09-18", latestPrice: 14.99 } })).toBe(true);
  });

  it.each([
    ["null", null],
    ["a list", [APPLE]],
    ["text", "AAPL"],
    ["an entry that is not an object", { AAPL: 173.72 }],
    ["a missing latest price", { AAPL: { ...APPLE, latestPrice: undefined } }],
    ["a latest price that is not a number", { AAPL: { ...APPLE, latestPrice: "336" } }],
    ["a latest price that is not finite", { AAPL: { ...APPLE, latestPrice: Number.NaN } }],
    ["a start price that is not a number", { AAPL: { ...APPLE, startPrice: "173" } }],
    ["a missing latest date", { AAPL: { ...APPLE, latestDate: undefined } }],
  ])("rejects %s", (_label, value) => {
    expect(isStartPrices(value)).toBe(false);
  });
});

describe("startPricesFingerprint", () => {
  it("is the same whatever order the tickers come in", () => {
    expect(startPricesFingerprint(["TSLA", "AAPL"], "2024-03-18")).toBe(startPricesFingerprint(["AAPL", "TSLA"], "2024-03-18"));
  });

  it("changes with the date, and with the tickers", () => {
    const base = startPricesFingerprint(["AAPL"], "2024-03-18");
    expect(startPricesFingerprint(["AAPL"], "2024-03-19")).not.toBe(base);
    expect(startPricesFingerprint(["AAPL", "TSLA"], "2024-03-18")).not.toBe(base);
  });
});
