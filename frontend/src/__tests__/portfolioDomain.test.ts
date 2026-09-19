import { describe, expect, it } from "vitest";
import { Security, totalValue, weightsByCategory, groupByCategory } from "../portfolio/domain";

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
