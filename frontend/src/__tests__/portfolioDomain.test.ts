import { describe, expect, it } from "vitest";
import {
  Security,
  groupByCategory,
  holdingsFingerprint,
  holdingsOf,
  parseHoldings,
  totalValue,
  weightsByCategory,
} from "../portfolio/domain";

function makeSecurity(overrides: Partial<ConstructorParameters<typeof Security>[0]> = {}) {
  return new Security({
    id: "1",
    ticker: "AAPL",
    quantity: 10,
    costBasis: 1000,
    category: "Technology",
    livePrice: null,
    ...overrides,
  });
}

describe("Security.marketValue", () => {
  it("uses live price times quantity when a live price is available", () => {
    const s = makeSecurity({ quantity: 10, livePrice: 150 });
    expect(s.marketValue()).toBe(1500);
  });

  it("falls back to cost basis when no live price is available", () => {
    const s = makeSecurity({ costBasis: 1000, livePrice: null });
    expect(s.marketValue()).toBe(1000);
  });
});

describe("totalValue", () => {
  it("sums market value across securities", () => {
    const securities = [
      makeSecurity({ id: "1", livePrice: 100, quantity: 2 }),
      makeSecurity({ id: "2", livePrice: null, costBasis: 300 }),
    ];
    expect(totalValue(securities)).toBe(500);
  });

  it("returns 0 for an empty portfolio", () => {
    expect(totalValue([])).toBe(0);
  });
});

describe("weightsByCategory", () => {
  it("aggregates value and weight per category", () => {
    const securities = [
      makeSecurity({ id: "1", category: "Technology", livePrice: 100, quantity: 1 }),
      makeSecurity({ id: "2", category: "Consumer", livePrice: 300, quantity: 1 }),
    ];
    const weights = weightsByCategory(securities);
    expect(weights).toEqual([
      { category: "Technology", value: 100, weight: 0.25 },
      { category: "Consumer", value: 300, weight: 0.75 },
    ]);
  });

  it("returns 0 weight for every category when total value is 0", () => {
    const securities = [makeSecurity({ costBasis: 0, livePrice: null })];
    expect(weightsByCategory(securities)).toEqual([
      { category: "Technology", value: 0, weight: 0 },
    ]);
  });
});

describe("groupByCategory", () => {
  it("groups securities under their category key", () => {
    const securities = [
      makeSecurity({ id: "1", category: "Technology" }),
      makeSecurity({ id: "2", category: "Consumer" }),
      makeSecurity({ id: "3", category: "Technology" }),
    ];
    const groups = groupByCategory(securities);
    expect(groups.get("Technology")?.map((s) => s.id)).toEqual(["1", "3"]);
    expect(groups.get("Consumer")?.map((s) => s.id)).toEqual(["2"]);
  });
});

describe("holdingsOf", () => {
  it("returns the shares held per ticker", () => {
    const holdings = holdingsOf([makeSecurity({ ticker: "AAPL", quantity: 10 })]);
    expect(holdings).toEqual([{ ticker: "AAPL", quantity: 10 }]);
  });

  it("upper-cases tickers and sums a ticker held in more than one lot", () => {
    const holdings = holdingsOf([
      makeSecurity({ id: "1", ticker: "aapl", quantity: 4 }),
      makeSecurity({ id: "2", ticker: "AAPL", quantity: 6 }),
    ]);
    expect(holdings).toEqual([{ ticker: "AAPL", quantity: 10 }]);
  });

  it("sorts by ticker so the same portfolio always gives the same result", () => {
    const a = holdingsOf([makeSecurity({ id: "1", ticker: "TSLA" }), makeSecurity({ id: "2", ticker: "AAPL" })]);
    const b = holdingsOf([makeSecurity({ id: "2", ticker: "AAPL" }), makeSecurity({ id: "1", ticker: "TSLA" })]);
    expect(a.map((h) => h.ticker)).toEqual(["AAPL", "TSLA"]);
    expect(holdingsFingerprint(a)).toBe(holdingsFingerprint(b));
  });

  it("leaves out entries that cannot be priced: a malformed ticker, or a quantity that is not positive", () => {
    const holdings = holdingsOf([
      makeSecurity({ id: "1", ticker: "GOOD", quantity: 1 }),
      makeSecurity({ id: "2", ticker: "SOME THING", quantity: 1 }),
      makeSecurity({ id: "3", ticker: "ZERO", quantity: 0 }),
      makeSecurity({ id: "4", ticker: "NEG", quantity: -2 }),
      makeSecurity({ id: "5", ticker: "NAN", quantity: Number.NaN }),
    ]);
    expect(holdings).toEqual([{ ticker: "GOOD", quantity: 1 }]);
  });

  it("returns nothing for an empty portfolio", () => {
    expect(holdingsOf([])).toEqual([]);
  });
});

describe("holdings fingerprints", () => {
  it("changes when a quantity or a ticker changes, and only then", () => {
    const base = [{ ticker: "AAPL", quantity: 10 }];
    expect(holdingsFingerprint(base)).toBe(holdingsFingerprint([{ ticker: "AAPL", quantity: 10 }]));
    expect(holdingsFingerprint(base)).not.toBe(holdingsFingerprint([{ ticker: "AAPL", quantity: 11 }]));
    expect(holdingsFingerprint(base)).not.toBe(holdingsFingerprint([{ ticker: "MSFT", quantity: 10 }]));
  });

  it("does not change when only a live price changes", () => {
    const before = holdingsOf([makeSecurity({ livePrice: null })]);
    const after = holdingsOf([makeSecurity({ livePrice: 187.5 })]);
    expect(holdingsFingerprint(before)).toBe(holdingsFingerprint(after));
  });

  it("round-trips through parseHoldings", () => {
    const holdings = [
      { ticker: "AAPL", quantity: 10 },
      { ticker: "TSLA", quantity: 2.5 },
    ];
    expect(parseHoldings(holdingsFingerprint(holdings))).toEqual(holdings);
  });
});

describe("Security.withQuantity", () => {
  it("returns the holding with the new quantity, and a cost basis that scales with it", () => {
    const s = makeSecurity({ quantity: 10, costBasis: 1500, livePrice: 200 });
    const doubled = s.withQuantity(20);

    expect(doubled.quantity).toBe(20);
    expect(doubled.costBasis).toBe(3000);
  });

  it("keeps the cost per share, whether the quantity goes up or down", () => {
    const s = makeSecurity({ quantity: 10, costBasis: 1500 });

    expect(s.withQuantity(25).costBasis / 25).toBeCloseTo(150, 10);
    expect(s.withQuantity(4).costBasis / 4).toBeCloseTo(150, 10);
  });

  it("keeps everything else, and leaves the original untouched", () => {
    const s = makeSecurity({ id: "7", ticker: "TSLA", category: "Growth", livePrice: 250 });
    const resized = s.withQuantity(3);

    expect(resized).toMatchObject({ id: "7", ticker: "TSLA", category: "Growth", livePrice: 250 });
    expect(s.quantity).toBe(10);
    expect(s.costBasis).toBe(1000);
  });
});

