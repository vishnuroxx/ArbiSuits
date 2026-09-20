// Tests for the generic graph loader: fresh cache, stale cache, no cache, failures, and fingerprints. Storage and clock are injected.
import { describe, expect, it, vi } from "vitest";
import { GRAPH_CACHE_TTL_MS, readGraphCache, writeGraphCache, type CacheStorage } from "../portfolio/graphCache";
import { loadGraphHistory, type GraphSource } from "../portfolio/loadGraphHistory";
import type { PriceHistory } from "../portfolio/priceHistory";

const KEY = "test.graph.v1";
const NOW = Date.UTC(2026, 8, 20, 12);
const OLD: PriceHistory = { dates: ["2026-09-01", "2026-09-02"], closes: [600, 610] };
const NEW: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [640, 650] };

function fakeStorage(): CacheStorage {
  const items = new Map<string, string>();
  return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

/** A storage that already holds `history`, saved `ageMs` before NOW. */
function storageWithCache(history: PriceHistory, ageMs: number, fingerprint = ""): CacheStorage {
  const storage = fakeStorage();
  writeGraphCache(storage, KEY, history, NOW - ageMs, fingerprint);
  return storage;
}

function run(fetchHistory: GraphSource["fetchHistory"], storage: CacheStorage | null, fingerprint?: string) {
  const delivered: PriceHistory[] = [];
  const done = loadGraphHistory({ key: KEY, fetchHistory, fingerprint }, (history) => delivered.push(history), {
    storage,
    now: () => NOW,
  });
  return { delivered, done };
}

describe("loadGraphHistory with no cache", () => {
  it("fetches, delivers the result once, and saves it for next time", async () => {
    const storage = fakeStorage();
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetchHistory, storage);
    await done;

    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([NEW]);
    expect(readGraphCache(storage, KEY)).toEqual({ savedAt: NOW, history: NEW, fingerprint: "" });
  });

  it("rejects when the fetch fails, so the caller can show an error", async () => {
    const { delivered, done } = run(vi.fn().mockRejectedValue(new Error("down")), fakeStorage());
    await expect(done).rejects.toThrow("down");
    expect(delivered).toEqual([]);
  });

  it("treats a corrupt cache entry as no cache", async () => {
    const storage: CacheStorage = { getItem: () => "{not json", setItem: () => {} };
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetchHistory, storage);
    await done;

    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([NEW]);
  });
});

describe("loadGraphHistory with a fresh cache", () => {
  it("delivers the cached data and makes no network request", async () => {
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetchHistory, storageWithCache(OLD, GRAPH_CACHE_TTL_MS - 1));
    await done;

    expect(delivered).toEqual([OLD]);
    expect(fetchHistory).not.toHaveBeenCalled();
  });
});

describe("loadGraphHistory with a stale cache", () => {
  it("delivers the cached data first, then the refreshed data, and saves the refresh", async () => {
    const storage = storageWithCache(OLD, GRAPH_CACHE_TTL_MS);
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetchHistory, storage);
    await done;

    expect(fetchHistory).toHaveBeenCalledTimes(1);
    expect(delivered).toEqual([OLD, NEW]);
    expect(readGraphCache(storage, KEY)).toEqual({ savedAt: NOW, history: NEW, fingerprint: "" });
  });

  it("delivers the cached data immediately, before the refresh finishes", async () => {
    let finishFetch!: (history: PriceHistory) => void;
    const fetchHistory = vi.fn(() => new Promise<PriceHistory>((resolve) => (finishFetch = resolve)));
    const { delivered, done } = run(fetchHistory, storageWithCache(OLD, GRAPH_CACHE_TTL_MS));

    expect(delivered).toEqual([OLD]);
    finishFetch(NEW);
    await done;
    expect(delivered).toEqual([OLD, NEW]);
  });

  it("keeps the cached data and does not reject when the refresh fails", async () => {
    const fetchHistory = vi.fn().mockRejectedValue(new Error("offline"));
    const { delivered, done } = run(fetchHistory, storageWithCache(OLD, GRAPH_CACHE_TTL_MS * 5));

    await expect(done).resolves.toBeUndefined();
    expect(delivered).toEqual([OLD]);
  });
});

describe("loadGraphHistory with a fingerprint", () => {
  it("uses a fresh cache saved for the same fingerprint", async () => {
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetchHistory, storageWithCache(OLD, 1000, "AAPL:10"), "AAPL:10");
    await done;

    expect(delivered).toEqual([OLD]);
    expect(fetchHistory).not.toHaveBeenCalled();
  });

  it("does not show a fresh cache that was saved for a different fingerprint, and fetches instead", async () => {
    const storage = storageWithCache(OLD, 1000, "AAPL:10");
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetchHistory, storage, "AAPL:11");
    await done;

    expect(delivered).toEqual([NEW]);
    expect(fetchHistory).toHaveBeenCalledTimes(1);
  });

  it("saves the fresh data with the new fingerprint, replacing the old entry", async () => {
    const storage = storageWithCache(OLD, 1000, "AAPL:10");
    await run(vi.fn().mockResolvedValue(NEW), storage, "AAPL:11").done;

    expect(readGraphCache(storage, KEY, "AAPL:11")?.history).toEqual(NEW);
    expect(readGraphCache(storage, KEY, "AAPL:10")).toBeNull();
  });

  it("does not fall back to another fingerprint's data when the fetch fails", async () => {
    const storage = storageWithCache(OLD, GRAPH_CACHE_TTL_MS * 5, "AAPL:10");
    const { delivered, done } = run(vi.fn().mockRejectedValue(new Error("offline")), storage, "AAPL:11");

    await expect(done).rejects.toThrow("offline");
    expect(delivered).toEqual([]);
  });
});

describe("loadGraphHistory with caching unavailable", () => {
  it("still fetches and delivers when storage is null (private mode, blocked)", async () => {
    const fetchHistory = vi.fn().mockResolvedValue(NEW);
    const { delivered, done } = run(fetchHistory, null);
    await done;

    expect(delivered).toEqual([NEW]);
  });
});
