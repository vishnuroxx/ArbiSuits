// Tests for the portfolio loader: its own cache key, the holdings sent to the API, and refetching when holdings change.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getPortfolioHistory } = vi.hoisted(() => ({ getPortfolioHistory: vi.fn() }));
vi.mock("../api", () => ({ getPortfolioHistory, getSpyHistory: vi.fn() }));

import type { Holding } from "../portfolio/domain";
import { readCache, type CacheStorage } from "../portfolio/cache";
import { loadPortfolioHistory, PORTFOLIO_CACHE_KEY } from "../portfolio/loadPortfolioHistory";
import { SPY_CACHE_KEY } from "../portfolio/loadSpyHistory";
import { isPriceHistory, type PriceHistory } from "../portfolio/priceHistory";

const NOW = Date.UTC(2026, 8, 20, 12);
const HISTORY: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [3600, 3650] };
const OTHER: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [5000, 5100] };
const HOLDINGS: Holding[] = [
  { ticker: "AAPL", quantity: 10 },
  { ticker: "TSLA", quantity: 5 },
];

function fakeStorage(): CacheStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

function load(holdings: Holding[], storage: CacheStorage | null) {
  const delivered: PriceHistory[] = [];
  const done = loadPortfolioHistory(holdings, (history) => delivered.push(history), { storage, now: () => NOW });
  return { delivered, done };
}

beforeEach(() => {
  getPortfolioHistory.mockReset();
});

describe("loadPortfolioHistory", () => {
  it("asks the API for the holdings' history and caches it under the portfolio key", async () => {
    getPortfolioHistory.mockResolvedValue(HISTORY);
    const storage = fakeStorage();
    const { delivered, done } = load(HOLDINGS, storage);
    await done;

    expect(getPortfolioHistory).toHaveBeenCalledWith(HOLDINGS);
    expect(delivered).toEqual([HISTORY]);
    expect([...storage.items.keys()]).toEqual([PORTFOLIO_CACHE_KEY]);
  });

  it("does not ask again for the same holdings while the cache is fresh", async () => {
    getPortfolioHistory.mockResolvedValue(HISTORY);
    const storage = fakeStorage();
    await load(HOLDINGS, storage).done;
    getPortfolioHistory.mockClear();

    const { delivered, done } = load(HOLDINGS, storage);
    await done;

    expect(delivered).toEqual([HISTORY]);
    expect(getPortfolioHistory).not.toHaveBeenCalled();
  });

  it("asks again when a quantity changes, and does not show the old line meanwhile", async () => {
    getPortfolioHistory.mockResolvedValueOnce(HISTORY).mockResolvedValueOnce(OTHER);
    const storage = fakeStorage();
    await load(HOLDINGS, storage).done;

    const resized = [{ ticker: "AAPL", quantity: 20 }, HOLDINGS[1]];
    const { delivered, done } = load(resized, storage);
    expect(delivered).toEqual([]);
    await done;

    expect(getPortfolioHistory).toHaveBeenCalledTimes(2);
    expect(getPortfolioHistory).toHaveBeenLastCalledWith(resized);
    expect(delivered).toEqual([OTHER]);
  });

  it("asks again when a security is added", async () => {
    getPortfolioHistory.mockResolvedValueOnce(HISTORY).mockResolvedValueOnce(OTHER);
    const storage = fakeStorage();
    await load(HOLDINGS, storage).done;
    await load([...HOLDINGS, { ticker: "MSFT", quantity: 1 }], storage).done;

    expect(getPortfolioHistory).toHaveBeenCalledTimes(2);
  });

  it("does not share a cache entry with the S&P 500", async () => {
    getPortfolioHistory.mockResolvedValue(HISTORY);
    const storage = fakeStorage();
    storage.setItem(SPY_CACHE_KEY, JSON.stringify({ savedAt: NOW, history: OTHER }));
    await load(HOLDINGS, storage).done;

    expect(readCache(storage, { key: SPY_CACHE_KEY, isValid: isPriceHistory })?.data).toEqual(OTHER);
    const slot = { key: PORTFOLIO_CACHE_KEY, isValid: isPriceHistory, fingerprint: JSON.stringify(HOLDINGS) };
    expect(readCache(storage, slot)?.data).toEqual(HISTORY);
  });

  it("rejects when the request fails and nothing is cached", async () => {
    getPortfolioHistory.mockRejectedValue(new Error("502"));
    await expect(load(HOLDINGS, fakeStorage()).done).rejects.toThrow("502");
  });
});
