// Tests for the graph browser cache. Storage is injected, so these do not depend on the jsdom localStorage.
import { describe, expect, it } from "vitest";
import {
  GRAPH_CACHE_TTL_MS,
  isFresh,
  readGraphCache,
  writeGraphCache,
  type CacheStorage,
} from "../portfolio/graphCache";
import type { PriceHistory } from "../portfolio/priceHistory";

const KEY = "test.graph.v1";
const HISTORY: PriceHistory = { dates: ["2026-09-17", "2026-09-18"], closes: [640.5, 645.25] };
const NOW = Date.UTC(2026, 8, 20, 12);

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

describe("graph cache round trip", () => {
  it("returns what was saved, with the time it was saved", () => {
    const storage = fakeStorage();
    writeGraphCache(storage, KEY, HISTORY, NOW);
    expect(readGraphCache(storage, KEY)).toEqual({ savedAt: NOW, history: HISTORY, fingerprint: "" });
  });

  it("returns null when nothing has been saved", () => {
    expect(readGraphCache(fakeStorage(), KEY)).toBeNull();
  });

  it("does not save data that is not a usable price history", () => {
    const storage = fakeStorage();
    writeGraphCache(storage, KEY, { dates: ["2026-09-18"], closes: [] }, NOW);
    writeGraphCache(storage, KEY, { dates: [], closes: [] }, NOW);
    expect(storage.items.size).toBe(0);
  });
});

describe("graph cache keys", () => {
  it("keeps each graph's data under its own key", () => {
    const storage = fakeStorage();
    const other: PriceHistory = { dates: ["2026-09-18"], closes: [1] };
    writeGraphCache(storage, "graph.a", HISTORY, NOW);
    writeGraphCache(storage, "graph.b", other, NOW);

    expect(readGraphCache(storage, "graph.a")?.history).toEqual(HISTORY);
    expect(readGraphCache(storage, "graph.b")?.history).toEqual(other);
  });

  it("reads nothing from a key that was never written", () => {
    const storage = fakeStorage();
    writeGraphCache(storage, "graph.a", HISTORY, NOW);
    expect(readGraphCache(storage, "graph.b")).toBeNull();
  });
});

describe("graph cache fingerprints", () => {
  it("returns data saved for the same fingerprint", () => {
    const storage = fakeStorage();
    writeGraphCache(storage, KEY, HISTORY, NOW, "AAPL:10");
    expect(readGraphCache(storage, KEY, "AAPL:10")).toEqual({ savedAt: NOW, history: HISTORY, fingerprint: "AAPL:10" });
  });

  it("ignores data saved for a different fingerprint, such as other holdings", () => {
    const storage = fakeStorage();
    writeGraphCache(storage, KEY, HISTORY, NOW, "AAPL:10");
    expect(readGraphCache(storage, KEY, "AAPL:11")).toBeNull();
  });

  it("ignores fingerprinted data when none is asked for, and the reverse", () => {
    const storage = fakeStorage();
    writeGraphCache(storage, KEY, HISTORY, NOW, "AAPL:10");
    expect(readGraphCache(storage, KEY)).toBeNull();

    const plain = fakeStorage();
    writeGraphCache(plain, KEY, HISTORY, NOW);
    expect(readGraphCache(plain, KEY, "AAPL:10")).toBeNull();
  });

  it("still reads an entry saved before fingerprints existed, as one that depends on nothing", () => {
    const legacy = JSON.stringify({ savedAt: NOW, history: HISTORY });
    expect(readGraphCache(storageHolding(legacy), KEY)).toEqual({ savedAt: NOW, history: HISTORY, fingerprint: "" });
  });
});

describe("graph cache reading bad data", () => {
  it.each([
    ["corrupt JSON", "{not json"],
    ["a JSON value that is not an object", "42"],
    ["a missing savedAt", JSON.stringify({ history: HISTORY })],
    ["a non-numeric savedAt", JSON.stringify({ savedAt: "yesterday", history: HISTORY })],
    ["mismatched dates and closes", JSON.stringify({ savedAt: NOW, history: { dates: ["2026-09-18"], closes: [1, 2] } })],
    ["a non-numeric close", JSON.stringify({ savedAt: NOW, history: { dates: ["2026-09-18"], closes: ["640"] } })],
    ["an empty history", JSON.stringify({ savedAt: NOW, history: { dates: [], closes: [] } })],
  ])("returns null for %s", (_label, raw) => {
    expect(readGraphCache(storageHolding(raw), KEY)).toBeNull();
  });
});

describe("graph cache when storage misbehaves", () => {
  it("does not throw when reading fails", () => {
    const storage: CacheStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {},
    };
    expect(readGraphCache(storage, KEY)).toBeNull();
  });

  it("does not throw when the storage quota is exceeded", () => {
    const storage: CacheStorage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    expect(() => writeGraphCache(storage, KEY, HISTORY, NOW)).not.toThrow();
  });
});

describe("isFresh", () => {
  const entry = { savedAt: NOW, history: HISTORY, fingerprint: "" };

  it("treats an entry saved just now as fresh", () => {
    expect(isFresh(entry, NOW)).toBe(true);
  });

  it("treats an entry one millisecond short of the TTL as fresh", () => {
    expect(isFresh(entry, NOW + GRAPH_CACHE_TTL_MS - 1)).toBe(true);
  });

  it("treats an entry exactly at the TTL as stale", () => {
    expect(isFresh(entry, NOW + GRAPH_CACHE_TTL_MS)).toBe(false);
  });

  it("treats an entry saved in the future as stale, so a clock change cannot pin it forever", () => {
    expect(isFresh(entry, NOW - 1)).toBe(false);
  });

  it("uses a one day TTL by default", () => {
    expect(GRAPH_CACHE_TTL_MS).toBe(24 * 60 * 60 * 1000);
  });
});
