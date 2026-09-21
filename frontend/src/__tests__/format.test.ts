// Unit tests for the number / currency / percentage formatting helpers.
import { describe, expect, it } from "vitest";
import {
  formatCurrency,
  formatNumber,
  formatPercentage,
  formatQuantity,
  formatRelativeTime,
  formatScaled,
} from "../utils/format";

describe("formatPercentage", () => {
  it("renders a fraction as a percent", () => {
    expect(formatPercentage(0.25)).toBe("25.0%");
  });

  it("handles negatives", () => {
    expect(formatPercentage(-0.1)).toBe("-10.0%");
  });
});

describe("formatCurrency", () => {
  it("uses compact notation for thousands", () => {
    expect(formatCurrency(1500)).toBe("$1.5K");
  });

  it("uses compact notation for millions", () => {
    expect(formatCurrency(2_000_000)).toBe("$2M");
  });
});

describe("formatNumber", () => {
  it("adds thousands separators", () => {
    expect(formatNumber(1_000_000)).toBe("1,000,000");
  });

  it("keeps up to two decimals", () => {
    expect(formatNumber(1234.5)).toBe("1,234.5");
  });
});

describe("formatRelativeTime", () => {
  const ago = (sec: number) => new Date(Date.now() - sec * 1000).toISOString();

  it("says 'just now' under a minute", () => {
    expect(formatRelativeTime(ago(30))).toBe("just now");
  });

  it("reports hours ago", () => {
    expect(formatRelativeTime(ago(3 * 3600))).toBe("3 hours ago");
  });

  it("reports days ago", () => {
    expect(formatRelativeTime(ago(2 * 86400))).toBe("2 days ago");
  });

  it("returns empty string for an unparseable date", () => {
    expect(formatRelativeTime("not-a-date")).toBe("");
  });
});

describe("formatScaled", () => {
  it("scales to a fixed unit with a suffix", () => {
    expect(formatScaled(122.15e9, "B")).toBe("122.15B");
    expect(formatScaled(1_500_000, "M")).toBe("1.5M");
  });

  it("delegates to compact currency for auto", () => {
    expect(formatScaled(2_000_000, "auto")).toBe("$2M");
  });

  it("keeps the sign on negatives", () => {
    expect(formatScaled(-8.57e9, "B")).toBe("-8.57B");
  });
});

describe("formatQuantity", () => {
  it("shows a whole quantity without decimals", () => {
    expect(formatQuantity(10)).toBe("10");
  });

  it("shows up to four decimals for a fractional quantity, with no trailing zeros", () => {
    expect(formatQuantity(11.6667)).toBe("11.6667");
    expect(formatQuantity(2.5)).toBe("2.5");
  });

  it("rounds anything beyond four decimals, so floating point noise never shows", () => {
    expect(formatQuantity(11.666666666666666)).toBe("11.6667");
    expect(formatQuantity(30.000000000000004)).toBe("30");
  });

  it("groups thousands", () => {
    expect(formatQuantity(1250.5)).toBe("1,250.5");
  });
});

