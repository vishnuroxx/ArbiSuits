// Tests for the SPY history browser cache. Storage is injected, so these do not depend on the jsdom localStorage.
import { describe, expect, it } from "vitest";
import {
  isFresh,
  readSpyCache,
  SPY_CACHE_TTL_MS,
  writeSpyCache,
  type CacheStorage,
} from "../portfolio/spyCache";
import type { PriceHistory } from "../portfolio/spyChart";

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

describe("spy cache round trip", () => {
  it("returns what was saved, with the time it was saved", () => {
    const storage = fakeStorage();
    writeSpyCache(storage, HISTORY, NOW);
    expect(readSpyCache(storage)).toEqual({ savedAt: NOW, history: HISTORY });
  });

  it("returns null when nothing has been saved", () => {
    expect(readSpyCache(fakeStorage())).toBeNull();
  });

  it("does not save data that is not a usable price history", () => {
    const storage = fakeStorage();
    writeSpyCache(storage, { dates: ["2026-09-18"], closes: [] }, NOW);
    writeSpyCache(storage, { dates: [], closes: [] }, NOW);
    expect(storage.items.size).toBe(0);
  });
});

describe("spy cache reading bad data", () => {
  it.each([
    ["corrupt JSON", "{not json"],
    ["a JSON value that is not an object", "42"],
    ["a missing savedAt", JSON.stringify({ history: HISTORY })],
    ["a non-numeric savedAt", JSON.stringify({ savedAt: "yesterday", history: HISTORY })],
    ["mismatched dates and closes", JSON.stringify({ savedAt: NOW, history: { dates: ["2026-09-18"], closes: [1, 2] } })],
    ["a non-numeric close", JSON.stringify({ savedAt: NOW, history: { dates: ["2026-09-18"], closes: ["640"] } })],
    ["an empty history", JSON.stringify({ savedAt: NOW, history: { dates: [], closes: [] } })],
  ])("returns null for %s", (_label, raw) => {
    expect(readSpyCache(storageHolding(raw))).toBeNull();
  });
});

describe("spy cache when storage misbehaves", () => {
  it("does not throw when reading fails", () => {
    const storage: CacheStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {},
    };
    expect(readSpyCache(storage)).toBeNull();
  });

  it("does not throw when the storage quota is exceeded", () => {
    const storage: CacheStorage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    expect(() => writeSpyCache(storage, HISTORY, NOW)).not.toThrow();
  });
});

describe("isFresh", () => {
  const entry = { savedAt: NOW, history: HISTORY };

  it("treats an entry saved just now as fresh", () => {
    expect(isFresh(entry, NOW)).toBe(true);
  });

  it("treats an entry one millisecond short of the TTL as fresh", () => {
    expect(isFresh(entry, NOW + SPY_CACHE_TTL_MS - 1)).toBe(true);
  });

  it("treats an entry exactly at the TTL as stale", () => {
    expect(isFresh(entry, NOW + SPY_CACHE_TTL_MS)).toBe(false);
  });

  it("treats an entry saved in the future as stale, so a clock change cannot pin it forever", () => {
    expect(isFresh(entry, NOW - 1)).toBe(false);
  });

  it("uses a one day TTL by default", () => {
    expect(SPY_CACHE_TTL_MS).toBe(24 * 60 * 60 * 1000);
  });
});
