// Tests for the browser cache. Storage is injected, so these do not depend on the jsdom localStorage.
import { describe, expect, it } from "vitest";
import { CACHE_TTL_MS, isFresh, readCache, writeCache, type CacheSlot, type CacheStorage } from "../portfolio/cache";
import { isPriceHistory, type PriceHistory } from "../portfolio/priceHistory";

const KEY = "test.graph.v1";
const HISTORY: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [640.5, 645.25] };
const NOW = Date.UTC(2026, 8, 20, 12);

/** A slot for graph points, the most common kind of cached data. */
const graph = (fingerprint?: string, key = KEY): CacheSlot<PriceHistory> => ({ key, isValid: isPriceHistory, fingerprint });

function fakeStorage(): CacheStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  };
}

function storageHolding(raw: string): CacheStorage {
  return { getItem: () => raw, setItem: () => {} };
}

describe("cache round trip", () => {
  it("returns what was saved, with the time it was saved", () => {
    const storage = fakeStorage();
    writeCache(storage, graph(), HISTORY, NOW);
    expect(readCache(storage, graph())).toEqual({ savedAt: NOW, data: HISTORY, fingerprint: "" });
  });

  it("returns null when nothing has been saved", () => {
    expect(readCache(fakeStorage(), graph())).toBeNull();
  });

  it("does not save data of the wrong shape", () => {
    const storage = fakeStorage();
    writeCache(storage, graph(), { dates: ["2026-09-18"], closes: [] }, NOW);
    writeCache(storage, graph(), { dates: [], closes: [] }, NOW);
    expect(storage.items.size).toBe(0);
  });
});

describe("cache with data that is not a graph", () => {
  const isCounts = (value: unknown): value is Record<string, number> =>
    typeof value === "object" && value !== null && Object.values(value).every((v) => typeof v === "number");
  const counts: CacheSlot<Record<string, number>> = { key: "test.counts.v1", isValid: isCounts };

  it("saves and reads any shape its validator accepts", () => {
    const storage = fakeStorage();
    writeCache(storage, counts, { AAPL: 3, TSLA: 5 }, NOW);
    expect(readCache(storage, counts)?.data).toEqual({ AAPL: 3, TSLA: 5 });
  });

  it("refuses data its validator rejects, on the way in and on the way out", () => {
    const storage = fakeStorage();
    writeCache(storage, counts, { AAPL: "three" } as never, NOW);
    expect(storage.items.size).toBe(0);

    storage.setItem(counts.key, JSON.stringify({ savedAt: NOW, data: { AAPL: "three" } }));
    expect(readCache(storage, counts)).toBeNull();
  });
});

describe("cache keys", () => {
  it("keeps each slot's data under its own key", () => {
    const storage = fakeStorage();
    const other: PriceHistory = { dates: ["2026-09-18"], closes: [1] };
    writeCache(storage, graph(undefined, "graph.a"), HISTORY, NOW);
    writeCache(storage, graph(undefined, "graph.b"), other, NOW);

    expect(readCache(storage, graph(undefined, "graph.a"))?.data).toEqual(HISTORY);
    expect(readCache(storage, graph(undefined, "graph.b"))?.data).toEqual(other);
  });

  it("reads nothing from a key that was never written", () => {
    const storage = fakeStorage();
    writeCache(storage, graph(undefined, "graph.a"), HISTORY, NOW);
    expect(readCache(storage, graph(undefined, "graph.b"))).toBeNull();
  });
});

describe("cache fingerprints", () => {
  it("returns data saved for the same fingerprint", () => {
    const storage = fakeStorage();
    writeCache(storage, graph("AAPL:10"), HISTORY, NOW);
    expect(readCache(storage, graph("AAPL:10"))).toEqual({ savedAt: NOW, data: HISTORY, fingerprint: "AAPL:10" });
  });

  it("ignores data saved for a different fingerprint, such as other holdings or another date", () => {
    const storage = fakeStorage();
    writeCache(storage, graph("AAPL:10"), HISTORY, NOW);
    expect(readCache(storage, graph("AAPL:11"))).toBeNull();
  });

  it("ignores fingerprinted data when none is asked for, and the reverse", () => {
    const storage = fakeStorage();
    writeCache(storage, graph("AAPL:10"), HISTORY, NOW);
    expect(readCache(storage, graph())).toBeNull();

    const plain = fakeStorage();
    writeCache(plain, graph(), HISTORY, NOW);
    expect(readCache(plain, graph("AAPL:10"))).toBeNull();
  });
});

describe("cache entries saved before it held anything but graph points", () => {
  it("still reads points saved under `history`, as data that depends on nothing", () => {
    const legacy = JSON.stringify({ savedAt: NOW, history: HISTORY });
    expect(readCache(storageHolding(legacy), graph())).toEqual({ savedAt: NOW, data: HISTORY, fingerprint: "" });
  });

  it("still reads points saved under `history` with a fingerprint", () => {
    const legacy = JSON.stringify({ savedAt: NOW, history: HISTORY, fingerprint: "AAPL:10" });
    expect(readCache(storageHolding(legacy), graph("AAPL:10"))?.data).toEqual(HISTORY);
  });
});

describe("cache reading bad data", () => {
  it.each([
    ["corrupt JSON", "{not json"],
    ["a JSON value that is not an object", "42"],
    ["a missing savedAt", JSON.stringify({ data: HISTORY })],
    ["a non-numeric savedAt", JSON.stringify({ savedAt: "yesterday", data: HISTORY })],
    ["mismatched dates and closes", JSON.stringify({ savedAt: NOW, data: { dates: ["2026-09-18"], closes: [1, 2] } })],
    ["a non-numeric close", JSON.stringify({ savedAt: NOW, data: { dates: ["2026-09-18"], closes: ["640"] } })],
    ["an empty history", JSON.stringify({ savedAt: NOW, data: { dates: [], closes: [] } })],
    ["no data at all", JSON.stringify({ savedAt: NOW })],
  ])("returns null for %s", (_label, raw) => {
    expect(readCache(storageHolding(raw), graph())).toBeNull();
  });
});

describe("cache when storage misbehaves", () => {
  it("does not throw when reading fails", () => {
    const storage: CacheStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {},
    };
    expect(readCache(storage, graph())).toBeNull();
  });

  it("does not throw when the storage quota is exceeded", () => {
    const storage: CacheStorage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    expect(() => writeCache(storage, graph(), HISTORY, NOW)).not.toThrow();
  });
});

describe("isFresh", () => {
  const entry = { savedAt: NOW };

  it("treats an entry saved just now as fresh", () => {
    expect(isFresh(entry, NOW)).toBe(true);
  });

  it("treats an entry one millisecond short of the TTL as fresh", () => {
    expect(isFresh(entry, NOW + CACHE_TTL_MS - 1)).toBe(true);
  });

  it("treats an entry exactly at the TTL as stale", () => {
    expect(isFresh(entry, NOW + CACHE_TTL_MS)).toBe(false);
  });

  it("treats an entry saved in the future as stale, so a clock change cannot pin it forever", () => {
    expect(isFresh(entry, NOW - 1)).toBe(false);
  });

  it("uses a one day TTL by default", () => {
    expect(CACHE_TTL_MS).toBe(24 * 60 * 60 * 1000);
  });
});
