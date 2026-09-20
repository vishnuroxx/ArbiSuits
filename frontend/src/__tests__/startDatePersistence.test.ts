// Tests for saving the chosen start date. Storage is injected, so these do not depend on the jsdom localStorage.
import { describe, expect, it } from "vitest";
import type { CacheStorage } from "../portfolio/cache";
import { loadStartDate, saveStartDate } from "../portfolio/persistence";

const TODAY = "2026-09-20";

function fakeStorage(initial?: string): CacheStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  if (initial !== undefined) items.set("arbisuits.portfolioStartDate.v1", initial);
  return { items, getItem: (key) => items.get(key) ?? null, setItem: (key, value) => void items.set(key, value) };
}

describe("loadStartDate", () => {
  it("returns null, the default of today, when nothing was saved", () => {
    expect(loadStartDate(fakeStorage(), TODAY)).toBeNull();
  });

  it("returns a saved date", () => {
    expect(loadStartDate(fakeStorage("2024-03-18"), TODAY)).toBe("2024-03-18");
  });

  it("returns null for the saved default, which is an empty string", () => {
    expect(loadStartDate(fakeStorage(""), TODAY)).toBeNull();
  });

  it("moves a saved date that has fallen out of the ten year window up to the earliest allowed one", () => {
    expect(loadStartDate(fakeStorage("2010-01-04"), TODAY)).toBe("2016-09-20");
  });

  it.each([
    ["garbage", "not a date"],
    ["a future date", "2027-01-01"],
    ["today", TODAY],
  ])("returns null for %s", (_label, saved) => {
    expect(loadStartDate(fakeStorage(saved), TODAY)).toBeNull();
  });

  it("returns null when there is no storage, or reading it fails", () => {
    expect(loadStartDate(null, TODAY)).toBeNull();
    const broken: CacheStorage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {},
    };
    expect(loadStartDate(broken, TODAY)).toBeNull();
  });
});

describe("saveStartDate", () => {
  it("saves the date so the next load returns it", () => {
    const storage = fakeStorage();
    saveStartDate("2024-03-18", storage);
    expect(loadStartDate(storage, TODAY)).toBe("2024-03-18");
  });

  it("saves the default as an empty string, so a reset survives a reload", () => {
    const storage = fakeStorage("2024-03-18");
    saveStartDate(null, storage);
    expect(storage.items.get("arbisuits.portfolioStartDate.v1")).toBe("");
    expect(loadStartDate(storage, TODAY)).toBeNull();
  });

  it("does not throw when there is no storage, or it is full", () => {
    const full: CacheStorage = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    expect(() => saveStartDate("2024-03-18", null)).not.toThrow();
    expect(() => saveStartDate("2024-03-18", full)).not.toThrow();
  });
});
