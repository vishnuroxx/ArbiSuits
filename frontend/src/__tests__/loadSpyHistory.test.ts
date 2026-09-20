// Tests for the S&P 500 loader: it is the generic loader plus the S&P 500's own cache key and fetcher.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSpyHistory } = vi.hoisted(() => ({ getSpyHistory: vi.fn() }));
vi.mock("../api", () => ({ getSpyHistory, getPortfolioHistory: vi.fn() }));

import { readCache, type CacheStorage } from "../portfolio/cache";
import { loadSpyHistory, SPY_CACHE_KEY } from "../portfolio/loadSpyHistory";
import { isPriceHistory, type PriceHistory } from "../portfolio/priceHistory";

const NOW = Date.UTC(2026, 8, 20, 12);
const HISTORY: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [640, 650] };

function fakeStorage(): CacheStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

beforeEach(() => {
  getSpyHistory.mockReset();
});

describe("loadSpyHistory", () => {
  it("fetches with the API's getSpyHistory by default and caches under the S&P 500 key", async () => {
    getSpyHistory.mockResolvedValue(HISTORY);
    const storage = fakeStorage();
    const delivered: PriceHistory[] = [];

    await loadSpyHistory((history) => delivered.push(history), { storage, now: () => NOW });

    expect(getSpyHistory).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([HISTORY]);
    expect([...storage.items.keys()]).toEqual([SPY_CACHE_KEY]);
    expect(readCache(storage, { key: SPY_CACHE_KEY, isValid: isPriceHistory })?.data).toEqual(HISTORY);
  });

  it("keeps the key it had before the cache was generalised", () => {
    expect(SPY_CACHE_KEY).toBe("arbisuits.spyHistory.v1");
  });

  it("still uses data a returning visitor saved in the old format", async () => {
    const storage = fakeStorage();
    storage.setItem(SPY_CACHE_KEY, JSON.stringify({ savedAt: NOW - 1000, history: HISTORY }));
    const delivered: PriceHistory[] = [];

    await loadSpyHistory((history) => delivered.push(history), { storage, now: () => NOW });

    expect(delivered).toEqual([HISTORY]);
    expect(getSpyHistory).not.toHaveBeenCalled();
  });

  it("uses an injected fetcher instead of the API when one is given", async () => {
    const fetchHistory = vi.fn().mockResolvedValue(HISTORY);
    await loadSpyHistory(() => {}, { storage: null, fetchHistory });

    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(getSpyHistory).not.toHaveBeenCalled();
  });
});
