// Tests for what a security's card shows: its price on the start date and its profit or loss since then.
import { describe, expect, it } from "vitest";
import { Security } from "../portfolio/domain";
import { viewOf, type PricingState } from "../portfolio/pricing";
import type { StartPrice } from "../portfolio/startPrices";

const DATE = "2024-03-18";

function security(overrides: Partial<ConstructorParameters<typeof Security>[0]> = {}) {
  return new Security({ id: "1", ticker: "AAPL", quantity: 10, costBasis: 1000, category: "Tech", livePrice: null, ...overrides });
}

const price = (overrides: Partial<StartPrice> = {}): StartPrice => ({
  startDate: DATE,
  startPrice: 100,
  latestDate: "2026-09-18",
  latestPrice: 150,
  ...overrides,
});

const ready = (prices: Record<string, StartPrice | null>): PricingState => ({ kind: "ready", prices, date: DATE });

describe("viewOf when the start date is today", () => {
  it("shows zero profit or loss against the current price, since nothing has moved", () => {
    const view = viewOf(security({ livePrice: 150 }), { kind: "today" });
    expect(view).toEqual({ entryPrice: 150, entryDate: null, gainLoss: { amount: 0, percent: 0 }, note: null });
  });

  it("shows nothing, with a note, when the security has no price yet", () => {
    const view = viewOf(security({ livePrice: null }), { kind: "today" });
    expect(view.entryPrice).toBeNull();
    expect(view.gainLoss).toBeNull();
    expect(view.note).toMatch(/no price yet/i);
  });
});

describe("viewOf while prices are loading or failed", () => {
  it("shows nothing but a loading note", () => {
    const view = viewOf(security({ livePrice: 150 }), { kind: "loading" });
    expect(view).toEqual({ entryPrice: null, entryDate: null, gainLoss: null, note: "Loading prices…" });
  });

  it("shows nothing but a failure note, and does not fall back to the typed price", () => {
    const view = viewOf(security({ livePrice: 150, costBasis: 1 }), { kind: "failed" });
    expect(view.gainLoss).toBeNull();
    expect(view.note).toBe("Couldn't load prices for this date.");
  });
});

describe("viewOf with prices for the start date", () => {
  it("compares the live price with the price on the start date, times the quantity", () => {
    const view = viewOf(security({ quantity: 10, livePrice: 150 }), ready({ AAPL: price({ startPrice: 100 }) }));
    expect(view.entryPrice).toBe(100);
    expect(view.entryDate).toBe(DATE);
    expect(view.gainLoss).toEqual({ amount: 500, percent: 0.5 });
    expect(view.note).toBeNull();
  });

  it("reports a loss as a negative amount and percent", () => {
    const view = viewOf(security({ quantity: 10, livePrice: 150 }), ready({ AAPL: price({ startPrice: 200 }) }));
    expect(view.gainLoss).toEqual({ amount: -500, percent: -0.25 });
  });

  it("uses the latest close when there is no live price", () => {
    const view = viewOf(security({ quantity: 10, livePrice: null }), ready({ AAPL: price({ startPrice: 100, latestPrice: 130 }) }));
    expect(view.gainLoss?.amount).toBe(300);
    expect(view.gainLoss?.percent).toBeCloseTo(0.3, 10);
  });

  it("prefers the live price over the latest close", () => {
    const view = viewOf(security({ quantity: 10, livePrice: 180 }), ready({ AAPL: price({ startPrice: 100, latestPrice: 130 }) }));
    expect(view.gainLoss?.amount).toBe(800);
  });

  it("does not use the price the user typed when adding the holding", () => {
    const view = viewOf(security({ quantity: 10, costBasis: 1, livePrice: 150 }), ready({ AAPL: price({ startPrice: 100 }) }));
    expect(view.gainLoss?.amount).toBe(500);
  });

  it("finds the prices whatever the case of the ticker", () => {
    const view = viewOf(security({ ticker: "aapl", livePrice: 150 }), ready({ AAPL: price() }));
    expect(view.gainLoss).not.toBeNull();
  });

  it("reports a flat position as exactly zero", () => {
    const view = viewOf(security({ livePrice: 100 }), ready({ AAPL: price({ startPrice: 100 }) }));
    expect(view.gainLoss).toEqual({ amount: 0, percent: 0 });
  });
});

describe("viewOf for a security with no usable start price", () => {
  it("says so for a ticker Yahoo has no data for", () => {
    const view = viewOf(security(), ready({ AAPL: null }));
    expect(view).toEqual({ entryPrice: null, entryDate: null, gainLoss: null, note: "No price data for this ticker." });
  });

  it("says so for a ticker missing from the response", () => {
    expect(viewOf(security(), ready({})).note).toBe("No price data for this ticker.");
  });

  it("does not invent a start price for a ticker that had not been listed yet", () => {
    const view = viewOf(security({ livePrice: 150 }), ready({ AAPL: price({ startDate: null, startPrice: null }) }));
    expect(view.entryPrice).toBeNull();
    expect(view.gainLoss).toBeNull();
    expect(view.note).toContain(DATE);
  });
});
