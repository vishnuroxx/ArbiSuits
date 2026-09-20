// Tests for the SPY history loader: fresh cache, stale cache, no cache, failures. Storage and clock are injected.
import { describe, expect, it, vi } from "vitest";

vi.mock("../api", () => ({ getSpyHistory: vi.fn() }));

import { loadSpyHistory } from "../portfolio/loadSpyHistory";
import { readSpyCache, SPY_CACHE_TTL_MS, writeSpyCache, type CacheStorage } from "../portfolio/spyCache";
import type { PriceHistory } from "../portfolio/spyChart";

const NOW = Date.UTC(2026, 8, 20, 12);
const OLD: PriceHistory = { dates: ["2026-09-01", "2026-09-02"], closes: [600, 610] };
const NEW: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [640, 650] };

function fakeStorage(): CacheStorage {
  const items = new Map<string, string>();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

/** A storage that already holds `history`, saved `ageMs` before NOW. */
function storageWithCache(history: PriceHistory, ageMs: number): CacheStorage {
  const storage = fakeStorage();
  writeSpyCache(storage, history, NOW - ageMs);
  return storage;
}

function run(options: Parameters<typeof loadSpyHistory>[1]) {
  const delivered: PriceHistory[] = [];
  const done = loadSpyHistory((history) => delivered.push(history), { now: () => NOW, ...options });
  return { delivered, done };
}

describe("loadSpyHistory with no cache", () => {
  it("fetches, delivers the result once, and saves it for next time", async () => {
    const storage = fakeStorage();
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run({ storage, fetchHistory });
    await done;

    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([NEW]);
    expect(readSpyCache(storage)).toEqual({ savedAt: NOW, history: NEW });
  });

  it("rejects when the fetch fails, so the caller can show an error", async () => {
    const { delivered, done } = run({ storage: fakeStorage(), fetchHistory: vi.fn().mockRejectedValue(new Error("down")) });
    await expect(done).rejects.toThrow("down");
    expect(delivered).toEqual([]);
  });

  it("treats a corrupt cache entry as no cache", async () => {
    const storage: CacheStorage = { getItem: () => "{not json", setItem: () => {} };
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run({ storage, fetchHistory });
    await done;

    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([NEW]);
  });
});

describe("loadSpyHistory with a fresh cache", () => {
  it("delivers the cached data and makes no network request", async () => {
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run({ storage: storageWithCache(OLD, SPY_CACHE_TTL_MS - 1), fetchHistory });
    await done;

    expect(delivered).toEqual([OLD]);
    expect(fetchHistory).not.toHaveBeenCalled();
  });
});

describe("loadSpyHistory with a stale cache", () => {
  it("delivers the cached data first, then the refreshed data, and saves the refresh", async () => {
    const storage = storageWithCache(OLD, SPY_CACHE_TTL_MS);
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run({ storage, fetchHistory });
    await done;

    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([OLD, NEW]);
    expect(readSpyCache(storage)).toEqual({ savedAt: NOW, history: NEW });
  });

  it("delivers the cached data immediately, before the refresh finishes", async () => {
    let finishFetch!: (history: PriceHistory) => void;
    const fetchHistory = vi.fn(() => new Promise<PriceHistory>((resolve) => (finishFetch = resolve)));
    const { delivered, done } = run({ storage: storageWithCache(OLD, SPY_CACHE_TTL_MS), fetchHistory });

    expect(delivered).toEqual([OLD]);
    finishFetch(NEW);
    await done;
    expect(delivered).toEqual([OLD, NEW]);
  });

  it("keeps the cached data and does not reject when the refresh fails", async () => {
    const fetchHistory = vi.fn().mockRejectedValue(new Error("offline"));
    const { delivered, done } = run({ storage: storageWithCache(OLD, SPY_CACHE_TTL_MS * 5), fetchHistory });

    await expect(done).resolves.toBeUndefined();
    expect(delivered).toEqual([OLD]);
  });
});

describe("loadSpyHistory with caching unavailable", () => {
  it("still fetches and delivers when storage is null (private mode, blocked)", async () => {
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run({ storage: null, fetchHistory });
    await done;

    expect(delivered).toEqual([NEW]);
  });
});
