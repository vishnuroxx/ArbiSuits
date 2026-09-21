// Tests for rebalancing: slider limits, proportional adjustment, and scaling quantities at a fixed cost per share.
import { describe, expect, it } from "vitest";
import { Security, totalValue, weightsByCategory } from "../portfolio/domain";
import {
  adjustWeights,
  describeWeights,
  MIN_CATEGORY_WEIGHT,
  MIN_QUANTITY,
  rebalanceSecurities,
  roundWeightsToPercent,
  weightLimits,
  weightsOf,
  type Weights,
} from "../portfolio/rebalance";

function security(id: string, category: string, quantity: number, entryPrice: number, livePrice: number | null): Security {
  return new Security({ id, ticker: id.toUpperCase(), quantity, costBasis: quantity * entryPrice, category, livePrice });
}

/** Stock 60% ($6,000: AAPL $3,000 + MSFT $3,000) and Bond 40% ($4,000), each bought below today's price. */
const portfolio = () => [
  security("aapl", "Stock", 30, 90, 100),
  security("msft", "Stock", 15, 180, 200),
  security("bnd", "Bond", 40, 95, 100),
];

const shares = (entries: Record<string, number>): Weights => new Map(Object.entries(entries));
const entryPrice = (s: Security) => s.costBasis / s.quantity;
const byId = (list: Security[], id: string) => list.find((s) => s.id === id)!;

describe("weightsOf", () => {
  it("turns category weights into a map, in the same order", () => {
    const map = weightsOf([
      { category: "Stock", value: 6, weight: 0.6 },
      { category: "Bond", value: 4, weight: 0.4 },
    ]);
    expect([...map]).toEqual([["Stock", 0.6], ["Bond", 0.4]]);
  });
});

describe("describeWeights", () => {
  it("lists each category with its rounded share, in order", () => {
    expect(describeWeights(new Map([["Gold", 0.99], ["Stock", 0.01]]))).toBe("Gold 99% · Stock 1%");
    expect(describeWeights(new Map([["Stock", 0.6034], ["Bond", 0.3966]]))).toBe("Stock 60% · Bond 40%");
  });

  it("returns an empty string when there are no categories", () => {
    expect(describeWeights(new Map())).toBe("");
  });

  it("always adds up to 100%, even when independent rounding would not", () => {
    // 1/3 each independently rounds to 33% + 33% + 33% = 99%.
    const thirds = describeWeights(new Map([["A", 1 / 3], ["B", 1 / 3], ["C", 1 / 3]]));
    const sum = (text: string) => text.split(" · ").reduce((total, part) => total + Number(part.match(/\d+/)![0]), 0);
    expect(sum(thirds)).toBe(100);

    // 0.335 + 0.335 + 0.33 independently rounds to 34% + 34% + 33% = 101%.
    const overflow = describeWeights(new Map([["A", 0.335], ["B", 0.335], ["C", 0.33]]));
    expect(sum(overflow)).toBe(100);
  });
});

describe("roundWeightsToPercent", () => {
  it("gives the leftover point to the category with the largest fractional remainder", () => {
    const result = roundWeightsToPercent(new Map([["A", 1 / 3], ["B", 1 / 3], ["C", 1 / 3]]));
    expect([...result.values()].reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe("weightLimits", () => {
  it("lets a category go from 1% up to 99% when one other category remains", () => {
    const { min, max } = weightLimits(shares({ Stock: 0.6, Bond: 0.4 }), "Stock");
    expect(min).toBe(MIN_CATEGORY_WEIGHT);
    expect(max).toBeCloseTo(0.99, 10);
  });

  it("stops the top of the range where the smallest other category would fall below the minimum", () => {
    const weights = shares({ A: 0.6, B: 0.1, C: 0.3 });
    const { max } = weightLimits(weights, "A");
    const afterwards = adjustWeights(weights, "A", max);
    expect(afterwards.get("B")).toBeCloseTo(MIN_CATEGORY_WEIGHT, 10);
    expect(afterwards.get("C")).toBeGreaterThan(MIN_CATEGORY_WEIGHT);
  });

  it("cannot move a category that is the only one", () => {
    expect(weightLimits(shares({ Stock: 1 }), "Stock")).toEqual({ min: 1, max: 1 });
  });

  it("does not push a category that is already tiny further out just by existing", () => {
    const { min } = weightLimits(shares({ Stock: 0.995, Tiny: 0.005 }), "Tiny");
    expect(min).toBe(0.005);
  });
});

describe("adjustWeights", () => {
  it("sets the dragged category and gives the other the rest", () => {
    const next = adjustWeights(shares({ Stock: 0.6, Bond: 0.4 }), "Stock", 0.7);
    expect(next.get("Stock")).toBeCloseTo(0.7, 10);
    expect(next.get("Bond")).toBeCloseTo(0.3, 10);
  });

  it("scales the other categories proportionally, keeping their ratios", () => {
    const next = adjustWeights(shares({ A: 0.5, B: 0.3, C: 0.2 }), "A", 0.6);
    expect(next.get("B")! / next.get("C")!).toBeCloseTo(0.3 / 0.2, 10);
    expect(next.get("B")).toBeCloseTo(0.24, 10);
    expect(next.get("C")).toBeCloseTo(0.16, 10);
  });

  it("always adds up to 1", () => {
    for (const weight of [0.01, 0.25, 0.5, 0.73, 0.99]) {
      const next = adjustWeights(shares({ A: 0.5, B: 0.3, C: 0.2 }), "B", weight);
      expect([...next.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    }
  });

  it("holds the weight within the category's limits", () => {
    const weights = shares({ Stock: 0.6, Bond: 0.4 });
    expect(adjustWeights(weights, "Stock", 1).get("Stock")).toBeCloseTo(0.99, 10);
    expect(adjustWeights(weights, "Stock", 0).get("Stock")).toBe(MIN_CATEGORY_WEIGHT);
    expect(adjustWeights(weights, "Stock", 1).get("Bond")).toBeCloseTo(0.01, 10);
  });

  it("does not change the weights it was given", () => {
    const weights = shares({ Stock: 0.6, Bond: 0.4 });
    adjustWeights(weights, "Stock", 0.7);
    expect([...weights]).toEqual([["Stock", 0.6], ["Bond", 0.4]]);
  });

  it("leaves a lone category at 100%", () => {
    expect([...adjustWeights(shares({ Stock: 1 }), "Stock", 0.5)]).toEqual([["Stock", 1]]);
  });

  it("ignores a non-finite weight instead of poisoning the split with NaN", () => {
    const weights = shares({ Stock: 0.6, Bond: 0.4 });
    for (const bad of [NaN, Infinity, -Infinity]) {
      const next = adjustWeights(weights, "Stock", bad);
      expect(Number.isFinite(next.get("Stock"))).toBe(true);
      expect(Number.isFinite(next.get("Bond"))).toBe(true);
      expect([...next.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    }
  });
});

describe("rebalanceSecurities: moving Stock from 60% to 70%", () => {
  const target = shares({ Stock: 0.7, Bond: 0.3 });

  it("raises every Stock quantity by the same factor and lowers every Bond quantity", () => {
    const after = rebalanceSecurities(portfolio(), target);

    expect(byId(after, "aapl").quantity).toBeCloseTo(30 * (7 / 6), 3);
    expect(byId(after, "msft").quantity).toBeCloseTo(15 * (7 / 6), 3);
    expect(byId(after, "bnd").quantity).toBeCloseTo(40 * 0.75, 3);
  });

  it("uses one factor for the whole category, so the holdings keep their proportions within it", () => {
    const before = portfolio();
    const after = rebalanceSecurities(before, target);

    const factor = (id: string) => byId(after, id).quantity / byId(before, id).quantity;
    expect(factor("aapl")).toBeCloseTo(factor("msft"), 4);
  });

  it("keeps the portfolio's total value", () => {
    const after = rebalanceSecurities(portfolio(), target);
    expect(totalValue(after)).toBeCloseTo(totalValue(portfolio()), 1);
  });

  it("lands each category on its target share", () => {
    const after = weightsByCategory(rebalanceSecurities(portfolio(), target));
    expect(after.find((w) => w.category === "Stock")!.weight).toBeCloseTo(0.7, 3);
    expect(after.find((w) => w.category === "Bond")!.weight).toBeCloseTo(0.3, 3);
  });

  it("leaves every holding's entry price where it was, so the cost scales with the quantity", () => {
    const before = portfolio();
    const after = rebalanceSecurities(before, target);

    for (const s of before) expect(entryPrice(byId(after, s.id))).toBeCloseTo(entryPrice(s), 8);
    expect(byId(after, "aapl").costBasis).toBeGreaterThan(byId(before, "aapl").costBasis);
    expect(byId(after, "bnd").costBasis).toBeLessThan(byId(before, "bnd").costBasis);
  });

  it("changes nothing but quantity and cost basis", () => {
    const before = byId(portfolio(), "aapl");
    const after = byId(rebalanceSecurities(portfolio(), target), "aapl");

    expect(after).toMatchObject({ id: before.id, ticker: before.ticker, category: before.category, livePrice: before.livePrice });
  });

  it("does not change the holdings it was given", () => {
    const before = portfolio();
    rebalanceSecurities(before, target);
    expect(before.map((s) => s.quantity)).toEqual([30, 15, 40]);
  });
});

describe("rebalanceSecurities: edge cases", () => {
  it("leaves a category already at its target exactly as it is", () => {
    const before = portfolio();
    const after = rebalanceSecurities(before, shares({ Stock: 0.6, Bond: 0.4 }));

    expect(after).toEqual(before);
    expect(byId(after, "aapl")).toBe(byId(before, "aapl"));
  });

  it("leaves a category that is missing from the target alone", () => {
    const before = portfolio();
    const after = rebalanceSecurities(before, shares({ Stock: 0.7 }));

    expect(byId(after, "bnd")).toBe(byId(before, "bnd"));
  });

  it("scales a holding with no live price too, valuing it at cost", () => {
    const before = [security("aapl", "Stock", 10, 100, null), security("bnd", "Bond", 10, 100, null)];
    const after = rebalanceSecurities(before, shares({ Stock: 0.75, Bond: 0.25 }));

    expect(byId(after, "aapl").quantity).toBeCloseTo(15, 3);
    expect(byId(after, "bnd").quantity).toBeCloseTo(5, 3);
    expect(entryPrice(byId(after, "aapl"))).toBeCloseTo(100, 8);
  });

  it("rounds quantities to 4 decimals", () => {
    const before = [security("a", "X", 1, 10, 10), security("b", "Y", 1, 10, 10)]; // 50% / 50% of $20
    const after = rebalanceSecurities(before, shares({ X: 1 / 3, Y: 2 / 3 }));

    expect(byId(after, "a").quantity).toBe(0.6667);
    expect(byId(after, "b").quantity).toBe(1.3333);
  });

  it("keeps the entry price exact even though the quantity is rounded", () => {
    const before = [security("aapl", "Stock", 3, 97.31, 100), security("bnd", "Bond", 7, 51.13, 60)];
    const after = rebalanceSecurities(before, shares({ Stock: 0.41, Bond: 0.59 }));

    expect(entryPrice(byId(after, "aapl"))).toBeCloseTo(97.31, 8);
    expect(entryPrice(byId(after, "bnd"))).toBeCloseTo(51.13, 8);
  });

  it("never rounds a holding down to zero shares", () => {
    const before = [security("tiny", "Stock", 0.0002, 100, 100), security("big", "Bond", 1000, 100, 100)];
    const currentShare = weightsByCategory(before).find((w) => w.category === "Stock")!.weight;
    // Ask for a tenth of its share: 0.0002 shares would become 0.00002, which rounds to nothing.
    const after = rebalanceSecurities(before, shares({ Stock: currentShare / 10, Bond: 1 - currentShare / 10 }));

    expect(byId(after, "tiny").quantity).toBe(MIN_QUANTITY);
  });

  it("is undone by rebalancing back to the original shares", () => {
    const before = portfolio();
    const there = rebalanceSecurities(before, shares({ Stock: 0.7, Bond: 0.3 }));
    const back = rebalanceSecurities(there, shares({ Stock: 0.6, Bond: 0.4 }));

    for (const s of before) expect(byId(back, s.id).quantity).toBeCloseTo(s.quantity, 2);
  });

  it("returns nothing for an empty portfolio", () => {
    expect(rebalanceSecurities([], shares({ Stock: 1 }))).toEqual([]);
  });
});
