// Tests for the store's rebalance action: it rewrites quantities and cost, and saves the result.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { savePortfolio } = vi.hoisted(() => ({ savePortfolio: vi.fn() }));
vi.mock("../portfolio/persistence", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../portfolio/persistence")>()),
  savePortfolio,
}));

import { Security } from "../portfolio/domain";
import { usePortfolioStore } from "../portfolio/store";

function security(id: string, category: string, quantity: number, entryPrice: number, livePrice: number) {
  return new Security({ id, ticker: id.toUpperCase(), quantity, costBasis: quantity * entryPrice, category, livePrice });
}

const holdings = () => [
  security("aapl", "Stock", 30, 90, 100),
  security("msft", "Stock", 15, 180, 200),
  security("bnd", "Bond", 40, 95, 100),
];

const state = () => usePortfolioStore.getState();
const held = (id: string) => state().securities.find((s) => s.id === id)!;

beforeEach(() => {
  usePortfolioStore.setState({ securities: holdings(), startDate: null });
  savePortfolio.mockReset();
});

describe("portfolio store rebalance", () => {
  it("moves every category to its target share, raising Stock and lowering Bond", () => {
    state().rebalance(new Map([["Stock", 0.7], ["Bond", 0.3]]));

    expect(held("aapl").quantity).toBeCloseTo(35, 3);
    expect(held("msft").quantity).toBeCloseTo(17.5, 3);
    expect(held("bnd").quantity).toBeCloseTo(30, 3);
  });

  it("keeps each holding's cost per share, so the cost basis moves with the quantity", () => {
    state().rebalance(new Map([["Stock", 0.7], ["Bond", 0.3]]));

    expect(held("aapl").costBasis / held("aapl").quantity).toBeCloseTo(90, 8);
    expect(held("bnd").costBasis / held("bnd").quantity).toBeCloseTo(95, 8);
    expect(held("aapl").costBasis).toBeCloseTo(35 * 90, 1);
  });

  it("saves the rebalanced holdings, so they are still there after a reload", () => {
    state().rebalance(new Map([["Stock", 0.7], ["Bond", 0.3]]));

    expect(savePortfolio).toHaveBeenCalledTimes(1);
    expect(savePortfolio).toHaveBeenCalledWith(state().securities);
    expect(savePortfolio.mock.calls[0][0].find((s: Security) => s.id === "aapl").quantity).toBeCloseTo(35, 3);
  });

  it("changes nothing else about the portfolio", () => {
    usePortfolioStore.setState({ startDate: "2024-03-18" });
    state().rebalance(new Map([["Stock", 0.7], ["Bond", 0.3]]));

    expect(state().startDate).toBe("2024-03-18");
    expect(state().securities.map((s) => s.id)).toEqual(["aapl", "msft", "bnd"]);
    expect(held("aapl")).toMatchObject({ ticker: "AAPL", category: "Stock", livePrice: 100 });
  });

  it("leaves a category that is already at its target untouched", () => {
    const before = held("bnd");
    state().rebalance(new Map([["Stock", 0.6], ["Bond", 0.4]]));

    expect(held("bnd")).toBe(before);
  });
});
