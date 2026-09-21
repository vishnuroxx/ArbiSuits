import { afterEach, describe, expect, it } from "vitest";
import { Security } from "../portfolio/domain";
import { loadPortfolio, savePortfolio } from "../portfolio/persistence";

const STORAGE_KEY = "arbisuits.portfolio.v1";

afterEach(() => {
  localStorage.clear();
});

describe("portfolio persistence", () => {
  it("round-trips securities through save and load", () => {
    const securities = [
      new Security({
        id: "1",
        ticker: "AAPL",
        quantity: 10,
        costBasis: 1000,
        category: "Technology",
        livePrice: 150,
      }),
    ];

    savePortfolio(securities);
    const loaded = loadPortfolio();

    expect(loaded).toHaveLength(1);
    expect(loaded[0]).toBeInstanceOf(Security);
    expect(loaded[0].marketValue()).toBe(1500);
  });

  it("returns an empty array when nothing is stored", () => {
    expect(loadPortfolio()).toEqual([]);
  });

  it("returns an empty array when stored data is corrupt", () => {
    localStorage.setItem(STORAGE_KEY, "{not valid json");
    expect(loadPortfolio()).toEqual([]);
  });

  it("returns an empty array when stored data is valid JSON but not an array", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: "1" }));
    expect(loadPortfolio()).toEqual([]);
  });

  it("drops entries with missing or malformed fields, keeping valid ones", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: "1", ticker: "AAPL", quantity: 10, costBasis: 1000, category: "Technology", livePrice: null },
        { id: "2", ticker: "BAD", quantity: "not a number", costBasis: 500, category: "Technology", livePrice: null },
        { id: "3", ticker: "MISSING" },
      ]),
    );
    const loaded = loadPortfolio();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe("1");
  });

  it("drops entries with a zero or negative quantity, which would divide by zero on rebalance", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { id: "1", ticker: "AAPL", quantity: 10, costBasis: 1000, category: "Technology", livePrice: null },
        { id: "2", ticker: "ZERO", quantity: 0, costBasis: 500, category: "Technology", livePrice: null },
        { id: "3", ticker: "NEG", quantity: -5, costBasis: 500, category: "Technology", livePrice: null },
      ]),
    );
    const loaded = loadPortfolio();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe("1");
  });

  it("does not throw when localStorage.setItem fails", () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error("quota exceeded");
    };
    try {
      expect(() => savePortfolio([])).not.toThrow();
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});
