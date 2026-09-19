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
});
