import { describe, expect, it } from "vitest";
import { makeReturnsScale, xForIndex } from "../components/Portfolio/SpyReturnsChart";

describe("makeReturnsScale", () => {
  it("maps the highest close to the top of the chart", () => {
    const toY = makeReturnsScale([100, 200, 150], 100, 0);
    expect(toY(200)).toBe(0);
  });

  it("maps the lowest close to the bottom of the chart", () => {
    const toY = makeReturnsScale([100, 200, 150], 100, 0);
    expect(toY(100)).toBe(100);
  });

  it("handles a flat series without dividing by zero", () => {
    const toY = makeReturnsScale([100, 100, 100], 100, 0);
    expect(Number.isFinite(toY(100))).toBe(true);
  });
});

describe("xForIndex", () => {
  it("places the first point at x=0 and the last at x=100", () => {
    expect(xForIndex(0, 5)).toBe(0);
    expect(xForIndex(4, 5)).toBe(100);
  });

  it("does not divide by zero for a single data point", () => {
    expect(xForIndex(0, 1)).toBe(0);
  });
});
