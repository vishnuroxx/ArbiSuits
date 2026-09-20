// Tests for the start-price loader: its cache key, what it sends, and refetching when the date or tickers change.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getStartPrices } = vi.hoisted(() => ({ getStartPrices: vi.fn() }));
vi.mock("../api", () => ({ getStartPrices, getSpyHistory: vi.fn(), getPortfolioHistory: vi.fn() }));

import type { CacheStorage } from "../portfolio/cache";
import { loadStartPrices } from "../portfolio/loadStartPrices";
import { START_PRICES_CACHE_KEY, type StartPrices } from "../portfolio/startPrices";

const NOW = Date.UTC(2026, 8, 20, 12);
const PRICES: StartPrices = {
  AAPL: { startDate: "2024-03-18", startPrice: 173.72, latestDate: "2026-09-18", latestPrice: 336.13 },
};

function fakeStorage(): CacheStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

function load(tickers: string[], date: string, storage: CacheStorage | null) {
  const delivered: StartPrices[] = [];
  const done = loadStartPrices(tickers, date, (prices) => delivered.push(prices), { storage, now: () => NOW });
  return { delivered, done };
}

beforeEach(() => {
  getStartPrices.mockReset();
  getStartPrices.mockResolvedValue(PRICES);
});

describe("loadStartPrices", () => {
  it("asks the API for the tickers on the date, and caches the answer under its own key", async () => {
    const storage = fakeStorage();
    const { delivered, done } = load(["AAPL"], "2024-03-18", storage);
    await done;

    expect(getStartPrices).toHaveBeenCalledWith(["AAPL"], "2024-03-18");
    expect(delivered).toEqual([PRICES]);
    expect([...storage.items.keys()]).toEqual([START_PRICES_CACHE_KEY]);
  });

  it("does not ask again for the same tickers and date while the cache is fresh", async () => {
    const storage = fakeStorage();
    await load(["AAPL"], "2024-03-18", storage).done;
    getStartPrices.mockClear();

    const { delivered, done } = load(["AAPL"], "2024-03-18", storage);
    await done;

    expect(delivered).toEqual([PRICES]);
    expect(getStartPrices).not.toHaveBeenCalled();
  });

  it("asks again when the start date changes, and does not show prices for the old date meanwhile", async () => {
    const storage = fakeStorage();
    await load(["AAPL"], "2024-03-18", storage).done;

    const { delivered, done } = load(["AAPL"], "2024-03-19", storage);
    expect(delivered).toEqual([]);
    await done;

    expect(getStartPrices).toHaveBeenCalledTimes(2);
    expect(getStartPrices).toHaveBeenLastCalledWith(["AAPL"], "2024-03-19");
  });

  it("asks again when a ticker is added", async () => {
    const storage = fakeStorage();
    await load(["AAPL"], "2024-03-18", storage).done;
    await load(["AAPL", "TSLA"], "2024-03-18", storage).done;

    expect(getStartPrices).toHaveBeenCalledTimes(2);
  });

  it("asks again when the date changes and then changes back, because the cache holds one date at a time", async () => {
    const storage = fakeStorage();
    await load(["AAPL"], "2024-03-18", storage).done;
    await load(["AAPL"], "2024-03-19", storage).done;
    await load(["AAPL"], "2024-03-18", storage).done;

    expect(getStartPrices).toHaveBeenCalledTimes(3);
  });

  it("uses an injected fetcher instead of the API when one is given", async () => {
    const fetchPrices = vi.fn().mockResolvedValue(PRICES);
    await loadStartPrices(["AAPL"], "2024-03-18", () => {}, { storage: null, fetchPrices });

    expect(fetchPrices).toHaveBeenCalledTimes(1);
    expect(getStartPrices).not.toHaveBeenCalled();
  });

  it("rejects when the request fails and nothing is cached", async () => {
    getStartPrices.mockRejectedValue(new Error("502"));
    await expect(load(["AAPL"], "2024-03-18", fakeStorage()).done).rejects.toThrow("502");
  });
});
