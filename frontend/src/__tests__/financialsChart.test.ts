// Scale math for the financials bar chart — verified without a DOM.
import { describe, expect, it } from "vitest";
import { makeScale } from "../components/FinancialsChart";

describe("makeScale", () => {
  it("puts the baseline at the bottom when all values are positive", () => {
    const { zeroY, bar } = makeScale([100, 50], 100, 0);
    expect(zeroY).toBe(100);
    expect(bar(100)).toEqual({ y: 0, height: 100 });
  });

  it("draws negatives below the zero baseline", () => {
    const { zeroY, bar } = makeScale([100, -100], 100, 0);
    expect(zeroY).toBe(50);
    const negative = bar(-100);
    expect(negative.y).toBe(zeroY);
    expect(negative.height).toBe(50);
  });
});
