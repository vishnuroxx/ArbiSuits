import { describe, expect, it } from "vitest";
import { categoryColor } from "../portfolio/categoryColor";

describe("categoryColor", () => {
  it("assigns distinct colors to the first few categories", () => {
    const order = ["Technology", "Consumer", "Cash"];
    const colors = order.map((c) => categoryColor(c, order));
    expect(new Set(colors).size).toBe(3);
  });

  it("assigns 5 distinct colors before the palette must repeat", () => {
    const order = ["A", "B", "C", "D", "E"];
    const colors = order.map((c) => categoryColor(c, order));
    expect(new Set(colors).size).toBe(5);
  });

  it("cycles the palette once there are more categories than colors", () => {
    const order = ["A", "B", "C", "D", "E", "F"];
    expect(categoryColor("A", order)).toBe(categoryColor("F", order));
  });

  it("gives the same category the same color across calls", () => {
    const order = ["Technology", "Consumer"];
    expect(categoryColor("Technology", order)).toBe(categoryColor("Technology", order));
  });
});
