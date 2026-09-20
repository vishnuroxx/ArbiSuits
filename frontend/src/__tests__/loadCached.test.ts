// Tests for the generic loader: fresh cache, stale cache, no cache, failures, fingerprints, and any data shape.
import { describe, expect, it, vi } from "vitest";
import { CACHE_TTL_MS, readCache, writeCache, type CacheSlot, type CacheStorage } from "../portfolio/cache";
import { loadCached } from "../portfolio/loadCached";
import { isPriceHistory, type PriceHistory } from "../portfolio/priceHistory";

const KEY = "test.graph.v1";
const NOW = Date.UTC(2026, 8, 20, 12);
const OLD: PriceHistory = { dates: ["2026-09-01", "2026-09-02"], closes: [600, 610] };
const NEW: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [640, 650] };

const graph = (fingerprint?: string): CacheSlot<PriceHistory> => ({ key: KEY, isValid: isPriceHistory, fingerprint });

function fakeStorage(): CacheStorage {
  const items = new Map<string, string>();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

/** A storage that already holds `history`, saved `ageMs` before NOW. */
function storageWithCache(history: PriceHistory, ageMs: number, fingerprint?: string): CacheStorage {
  const storage = fakeStorage();
  writeCache(storage, graph(fingerprint), history, NOW - ageMs);
  return storage;
}

function run(fetch: () => Promise<PriceHistory>, storage: CacheStorage | null, fingerprint?: string) {
  const delivered: PriceHistory[] = [];
  const done = loadCached({ ...graph(fingerprint), fetch }, (history) => delivered.push(history), {
    storage,
    now: () => NOW,
  });
  return { delivered, done };
}

describe("loadCached with no cache", () => {
  it("fetches, delivers the result once, and saves it for next time", async () => {
    const storage = fakeStorage();
    const fetch = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetch, storage);
    await done;

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([NEW]);
    expect(readCache(storage, graph())).toEqual({ savedAt: NOW, data: NEW, fingerprint: "" });
  });

  it("rejects when the fetch fails, so the caller can show an error", async () => {
    const { delivered, done } = run(vi.fn().mockRejectedValue(new Error("down")), fakeStorage());
    await expect(done).rejects.toThrow("down");
    expect(delivered).toEqual([]);
  });

  it("treats a corrupt cache entry as no cache", async () => {
    const storage: CacheStorage = { getItem: () => "{not json", setItem: () => {} };
    const fetch = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetch, storage);
    await done;

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([NEW]);
  });
});

describe("loadCached with a fresh cache", () => {
  it("delivers the cached data and makes no network request", async () => {
    const fetch = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetch, storageWithCache(OLD, CACHE_TTL_MS - 1));
    await done;

    expect(delivered).toEqual([OLD]);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("loadCached with a stale cache", () => {
  it("delivers the cached data first, then the refreshed data, and saves the refresh", async () => {
    const storage = storageWithCache(OLD, CACHE_TTL_MS);
    const fetch = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetch, storage);
    await done;

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([OLD, NEW]);
    expect(readCache(storage, graph())).toEqual({ savedAt: NOW, data: NEW, fingerprint: "" });
  });

  it("delivers the cached data immediately, before the refresh finishes", async () => {
    let finishFetch!: (history: PriceHistory) => void;
    const fetch = vi.fn(() => new Promise<PriceHistory>((resolve) => (finishFetch = resolve)));
    const { delivered, done } = run(fetch, storageWithCache(OLD, CACHE_TTL_MS));

    expect(delivered).toEqual([OLD]);
    finishFetch(NEW);
    await done;
    expect(delivered).toEqual([OLD, NEW]);
  });

  it("keeps the cached data and does not reject when the refresh fails", async () => {
    const fetch = vi.fn().mockRejectedValue(new Error("offline"));
    const { delivered, done } = run(fetch, storageWithCache(OLD, CACHE_TTL_MS * 5));

    await expect(done).resolves.toBeUndefined();
    expect(delivered).toEqual([OLD]);
  });
});

describe("loadCached with a fingerprint", () => {
  it("uses a fresh cache saved for the same fingerprint", async () => {
    const fetch = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetch, storageWithCache(OLD, 1000, "AAPL:10"), "AAPL:10");
    await done;

    expect(delivered).toEqual([OLD]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not show a fresh cache that was saved for a different fingerprint, and fetches instead", async () => {
    const storage = storageWithCache(OLD, 1000, "AAPL:10");
    const fetch = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetch, storage, "AAPL:11");
    await done;

    expect(delivered).toEqual([NEW]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("saves the fresh data with the new fingerprint, replacing the old entry", async () => {
    const storage = storageWithCache(OLD, 1000, "AAPL:10");
    await run(vi.fn().mockResolvedValue(NEW), storage, "AAPL:11").done;

    expect(readCache(storage, graph("AAPL:11"))?.data).toEqual(NEW);
    expect(readCache(storage, graph("AAPL:10"))).toBeNull();
  });

  it("does not fall back to another fingerprint's data when the fetch fails", async () => {
    const storage = storageWithCache(OLD, CACHE_TTL_MS * 5, "AAPL:10");
    const { delivered, done } = run(vi.fn().mockRejectedValue(new Error("offline")), storage, "AAPL:11");

    await expect(done).rejects.toThrow("offline");
    expect(delivered).toEqual([]);
  });
});

describe("loadCached with caching unavailable", () => {
  it("still fetches and delivers when storage is null (private mode, blocked)", async () => {
    const fetch = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetch, null);
    await done;

    expect(delivered).toEqual([NEW]);
  });
});

describe("loadCached with data that is not a graph", () => {
  const isNames = (value: unknown): value is string[] => Array.isArray(value) && value.every((v) => typeof v === "string");

  it("caches and reuses any shape its validator accepts", async () => {
    const storage = fakeStorage();
    const source = { key: "test.names.v1", isValid: isNames, fetch: vi.fn().mockResolvedValue(["AAPL", "TSLA"]) };
    const first: string[][] = [];
    const second: string[][] = [];

    await loadCached(source, (names) => first.push(names), { storage, now: () => NOW });
    await loadCached(source, (names) => second.push(names), { storage, now: () => NOW });

    expect(first).toEqual([["AAPL", "TSLA"]]);
    expect(second).toEqual([["AAPL", "TSLA"]]);
    expect(source.fetch).toHaveBeenCalledTimes(1);
  });
});
