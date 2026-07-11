// Unit tests for the number / currency / percentage formatting helpers.
import { describe, expect, it } from "vitest";
import { formatCurrency, formatNumber, formatPercentage } from "../utils/format";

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
