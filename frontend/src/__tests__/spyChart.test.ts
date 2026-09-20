import { describe, expect, it } from "vitest";
import {
  buildSpyChartModel,
  formatSignedPercent,
  niceTicks,
  todayIso,
  type PriceHistory,
} from "../portfolio/spyChart";

const LAST_DATE = "2026-09-18";
const DAY_MS = 86_400_000;

/** Weekly closes ending on LAST_DATE, oldest first, rising by 1 each week from 100 (or falling if `falling`). */
function makeHistory(weeks = 522, falling = false): PriceHistory {
  const end = Date.UTC(2026, 8, 18);
  const dates: string[] = [];
  const closes: number[] = [];
  for (let k = weeks; k >= 0; k--) {
    dates.push(new Date(end - k * 7 * DAY_MS).toISOString().slice(0, 10));
    closes.push(falling ? 1000 - (weeks - k) : 100 + (weeks - k));
  }
  return { dates, closes };
}

describe("niceTicks", () => {
  it("returns round, evenly spaced values", () => {
    expect(niceTicks(0, 186)).toEqual([0, 50, 100, 150]);
  });

  it("includes negative values and zero when the range spans them", () => {
    expect(niceTicks(-3.2, 6)).toEqual([-2, 0, 2, 4, 6]);
  });

  it("never returns a tick outside the requested range", () => {
    for (const [min, max] of [[0, 186], [-3.2, 6], [-4, 229], [-0.12, 0.12]]) {
      const ticks = niceTicks(min, max);
      expect(Math.min(...ticks)).toBeGreaterThanOrEqual(min);
      expect(Math.max(...ticks)).toBeLessThanOrEqual(max);
    }
  });

  it("still returns a usable axis for a flat series", () => {
    const ticks = niceTicks(0, 0);
    expect(ticks.length).toBeGreaterThanOrEqual(2);
    expect(ticks).toContain(0);
  });

  it("does not leak floating point noise into tick values", () => {
    expect(niceTicks(0, 0.3)).toEqual([0, 0.1, 0.2, 0.3]);
  });
});

describe("formatSignedPercent", () => {
  it("adds a plus sign to gains", () => {
    expect(formatSignedPercent(8.24, 1)).toBe("+8.2%");
  });

  it("keeps the minus sign on losses", () => {
    expect(formatSignedPercent(-3, 1)).toBe("-3.0%");
  });

  it("leaves zero unsigned, including a tiny negative that rounds to zero", () => {
    expect(formatSignedPercent(0)).toBe("0%");
    expect(formatSignedPercent(-0.04, 1)).toBe("0.0%");
  });
});

describe("todayIso", () => {
  it("formats the local calendar date as YYYY-MM-DD", () => {
    expect(todayIso(new Date(2026, 8, 5))).toBe("2026-09-05");
  });
});

describe("buildSpyChartModel window", () => {
  it("keeps only the prices inside the selected range", () => {
    const model = buildSpyChartModel(makeHistory(), "6M", LAST_DATE)!;
    expect(model.points).toHaveLength(27);
    expect(model.points[model.points.length - 1].x).toBe(100);
  });

  it("shows more history for longer ranges", () => {
    const history = makeHistory();
    const sizes = (["6M", "1Y", "5Y", "10Y"] as const).map(
      (range) => buildSpyChartModel(history, range, LAST_DATE)!.points.length,
    );
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(new Set(sizes).size).toBe(4);
  });

  it("measures return from the first close inside the window", () => {
    const history = makeHistory();
    const model = buildSpyChartModel(history, "6M", LAST_DATE)!;
    const n = history.closes.length;
    const expected = (history.closes[n - 1] / history.closes[n - 27] - 1) * 100;
    expect(model.totalReturn).toBeCloseTo(expected, 6);
  });

  it("returns null when there is no history", () => {
    expect(buildSpyChartModel({ dates: [], closes: [] }, "6M", LAST_DATE)).toBeNull();
  });

  it("returns null when the window holds fewer than two prices", () => {
    expect(buildSpyChartModel({ dates: [LAST_DATE], closes: [100] }, "6M", LAST_DATE)).toBeNull();
  });
});

describe("buildSpyChartModel y axis", () => {
  it("always includes a 0% baseline and starts the line on it", () => {
    for (const falling of [false, true]) {
      const model = buildSpyChartModel(makeHistory(522, falling), "6M", LAST_DATE)!;
      const baseline = model.yTicks.find((tick) => tick.label === "0%")!;
      expect(baseline).toBeDefined();
      expect(model.points[0].y).toBeCloseTo(baseline.y, 6);
    }
  });

  it("labels gains with a plus sign and losses with a minus sign", () => {
    const rising = buildSpyChartModel(makeHistory(), "6M", LAST_DATE)!;
    const falling = buildSpyChartModel(makeHistory(522, true), "6M", LAST_DATE)!;
    expect(rising.yTicks.some((tick) => tick.label.startsWith("+"))).toBe(true);
    expect(falling.yTicks.some((tick) => tick.label.startsWith("-"))).toBe(true);
  });

  it("fits the axis to the data instead of reaching down to the next round step", () => {
    const model = buildSpyChartModel(makeHistory(), "10Y", LAST_DATE)!;
    const baseline = model.yTicks.find((tick) => tick.label === "0%")!;
    expect(model.yTicks.some((tick) => tick.label.startsWith("-"))).toBe(false);
    expect(baseline.y).toBeGreaterThan(90);
  });

  it("puts higher returns nearer the top", () => {
    const model = buildSpyChartModel(makeHistory(), "6M", LAST_DATE)!;
    const ys = model.points.map((p) => p.y);
    expect(ys[ys.length - 1]).toBeLessThan(ys[0]);
  });
});

describe("buildSpyChartModel x axis", () => {
  const labelsFor = (range: "6M" | "1Y" | "5Y" | "10Y") =>
    buildSpyChartModel(makeHistory(), range, LAST_DATE)!.xTicks.map((tick) => tick.label);

  it("labels 6 months by month", () => {
    expect(labelsFor("6M")).toEqual(["Apr", "May", "Jun", "Jul", "Aug", "Sep"]);
  });

  it("labels 1 year every second month, showing the year at January", () => {
    expect(labelsFor("1Y")).toEqual(["Nov", "2026", "Mar", "May", "Jul", "Sep"]);
  });

  it("labels 5 years by year", () => {
    expect(labelsFor("5Y")).toEqual(["2022", "2023", "2024", "2025", "2026"]);
  });

  it("labels 10 years every second year", () => {
    expect(labelsFor("10Y")).toEqual(["2018", "2020", "2022", "2024", "2026"]);
  });

  it("orders ticks left to right, inside the plot", () => {
    const xs = buildSpyChartModel(makeHistory(), "1Y", LAST_DATE)!.xTicks.map((tick) => tick.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(xs.every((x) => x >= 0 && x <= 100)).toBe(true);
  });
});

describe("buildSpyChartModel portfolio-created marker", () => {
  it("sits at the right edge when the portfolio was created on the last price date", () => {
    const marker = buildSpyChartModel(makeHistory(), "6M", LAST_DATE)!.createdMarker!;
    expect(marker.x).toBe(100);
    expect(marker.dateLabel).toBe("Sep 2026");
  });

  it("stays at the right edge when today is after the last price date (market closed)", () => {
    const model = buildSpyChartModel(makeHistory(), "6M", "2026-09-20")!;
    expect(model.createdMarker!.x).toBe(100);
    expect(model.points[model.points.length - 1].x).toBeLessThan(100);
  });

  it("sits at the creation date when it falls inside the window", () => {
    const marker = buildSpyChartModel(makeHistory(), "6M", "2026-06-15")!.createdMarker!;
    expect(marker.x).toBeCloseTo((89 / 184) * 100, 1);
    expect(marker.dateLabel).toBe("Jun 2026");
  });

  it("is hidden when the portfolio was created before the window starts", () => {
    const model = buildSpyChartModel(makeHistory(), "6M", "2020-01-01")!;
    expect(model.createdMarker).toBeNull();
  });

  it("is shown on a longer range that reaches back to the creation date", () => {
    const model = buildSpyChartModel(makeHistory(), "10Y", "2020-01-01")!;
    expect(model.createdMarker!.dateLabel).toBe("Jan 2020");
  });
});
