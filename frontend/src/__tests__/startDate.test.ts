import { describe, expect, it } from "vitest";
import { earliestStartDate, isValidStartDate, normalizeStartDate } from "../portfolio/startDate";

const TODAY = "2026-09-20";

describe("earliestStartDate", () => {
  it("is the same calendar day ten years earlier", () => {
    expect(earliestStartDate("2026-09-20")).toBe("2016-09-20");
    expect(earliestStartDate("2026-03-01")).toBe("2016-03-01");
  });

  it("uses the 28th when 29 February has no counterpart ten years earlier", () => {
    expect(earliestStartDate("2028-02-29")).toBe("2018-02-28");
  });
});

describe("isValidStartDate", () => {
  it("accepts today and the earliest allowed date", () => {
    expect(isValidStartDate(TODAY, TODAY)).toBe(true);
    expect(isValidStartDate("2016-09-20", TODAY)).toBe(true);
  });

  it("accepts a date in between", () => {
    expect(isValidStartDate("2024-03-18", TODAY)).toBe(true);
  });

  it("rejects the day before the earliest allowed date, and tomorrow", () => {
    expect(isValidStartDate("2016-09-19", TODAY)).toBe(false);
    expect(isValidStartDate("2026-09-21", TODAY)).toBe(false);
  });

  it.each([
    ["an empty string", ""],
    ["text", "yesterday"],
    ["a date without dashes", "20240318"],
    ["a day that does not exist", "2026-02-30"],
    ["a month that does not exist", "2026-13-01"],
    ["a partial year, as typed into a date input", "0002-03-18"],
  ])("rejects %s", (_label, value) => {
    expect(isValidStartDate(value, TODAY)).toBe(false);
  });
});

describe("normalizeStartDate", () => {
  it("keeps a valid past date", () => {
    expect(normalizeStartDate("2024-03-18", TODAY)).toBe("2024-03-18");
  });

  it("gives null, the default of today, for today itself", () => {
    expect(normalizeStartDate(TODAY, TODAY)).toBeNull();
  });

  it.each([
    ["nothing", null],
    ["undefined", undefined],
    ["an empty string", ""],
    ["text", "not a date"],
    ["a future date", "2026-09-21"],
    ["a date that does not exist", "2026-02-30"],
  ])("gives null for %s", (_label, value) => {
    expect(normalizeStartDate(value, TODAY)).toBeNull();
  });

  it("moves a date older than the ten year window up to the earliest allowed date", () => {
    expect(normalizeStartDate("2010-01-04", TODAY)).toBe("2016-09-20");
  });
});
