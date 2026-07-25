// Unit tests for the number / currency / percentage formatting helpers.
import { describe, expect, it } from "vitest";
import {
  formatCurrency,
  formatNumber,
  formatPercentage,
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
