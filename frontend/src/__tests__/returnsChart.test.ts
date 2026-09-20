import { describe, expect, it } from "vitest";
import type { PriceHistory } from "../portfolio/priceHistory";
import {
  buildChartModel,
  formatSignedPercent,
  niceTicks,
  todayIso,
  type ChartModel,
  type RangeKey,
} from "../portfolio/returnsChart";

const LAST_DATE = "2026-09-18";
const DAY_MS = 86_400_000;

/** Weekly points ending on LAST_DATE, oldest first. `closeAt(i)` is the value i weeks after the first point. */
function weekly(closeAt: (i: number) => number, weeks = 522): PriceHistory {
  const end = Date.UTC(2026, 8, 18);
  const dates: string[] = [];
  const closes: number[] = [];
  for (let k = weeks; k >= 0; k--) {
    dates.push(new Date(end - k * 7 * DAY_MS).toISOString().slice(0, 10));
    closes.push(closeAt(weeks - k));
  }
  return { dates, closes };
}

/** Rising by 1 each week from 100 (or falling by 1 from 1000 if `falling`). */
function makeHistory(weeks = 522, falling = false): PriceHistory {
  return weekly((i) => (falling ? 1000 - i : 100 + i), weeks);
}

function spyModel(history: PriceHistory, range: RangeKey = "6M", createdAt = LAST_DATE): ChartModel {
  return buildChartModel([{ id: "spy", history }], range, createdAt)!;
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

describe("buildChartModel window", () => {
  it("keeps only the prices inside the selected range", () => {
    const { points } = spyModel(makeHistory()).lines[0];
    expect(points).toHaveLength(27);
    expect(points[points.length - 1].x).toBe(100);
  });

  it("shows more history for longer ranges", () => {
    const history = makeHistory();
    const sizes = (["6M", "1Y", "5Y", "10Y"] as const).map((range) => spyModel(history, range).lines[0].points.length);
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
    expect(new Set(sizes).size).toBe(4);
  });

  it("measures return from the first close inside the window", () => {
    const history = makeHistory();
    const n = history.closes.length;
    const expected = (history.closes[n - 1] / history.closes[n - 27] - 1) * 100;
    expect(spyModel(history).lines[0].totalReturn).toBeCloseTo(expected, 6);
  });

  it("returns null when there is no history", () => {
    expect(buildChartModel([{ id: "spy", history: { dates: [], closes: [] } }], "6M", LAST_DATE)).toBeNull();
  });

  it("returns null when the window holds fewer than two prices", () => {
    expect(buildChartModel([{ id: "spy", history: { dates: [LAST_DATE], closes: [100] } }], "6M", LAST_DATE)).toBeNull();
  });
});

describe("buildChartModel y axis", () => {
  it("always includes a 0% baseline and starts the line on it", () => {
    for (const falling of [false, true]) {
      const model = spyModel(makeHistory(522, falling));
      const baseline = model.yTicks.find((tick) => tick.label === "0%")!;
      expect(baseline).toBeDefined();
      expect(model.lines[0].points[0].y).toBeCloseTo(baseline.y, 6);
    }
  });

  it("labels gains with a plus sign and losses with a minus sign", () => {
    expect(spyModel(makeHistory()).yTicks.some((tick) => tick.label.startsWith("+"))).toBe(true);
    expect(spyModel(makeHistory(522, true)).yTicks.some((tick) => tick.label.startsWith("-"))).toBe(true);
  });

  it("fits the axis to the data instead of reaching down to the next round step", () => {
    const model = spyModel(makeHistory(), "10Y");
    const baseline = model.yTicks.find((tick) => tick.label === "0%")!;
    expect(model.yTicks.some((tick) => tick.label.startsWith("-"))).toBe(false);
    expect(baseline.y).toBeGreaterThan(90);
  });

  it("puts higher returns nearer the top", () => {
    const ys = spyModel(makeHistory()).lines[0].points.map((p) => p.y);
    expect(ys[ys.length - 1]).toBeLessThan(ys[0]);
  });
});

describe("buildChartModel x axis", () => {
  const labelsFor = (range: RangeKey) => spyModel(makeHistory(), range).xTicks.map((tick) => tick.label);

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
    const xs = spyModel(makeHistory(), "1Y").xTicks.map((tick) => tick.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(xs.every((x) => x >= 0 && x <= 100)).toBe(true);
  });
});

describe("buildChartModel portfolio-created marker", () => {
  it("sits at the right edge when the portfolio was created on the last price date", () => {
    const marker = spyModel(makeHistory()).createdMarker!;
    expect(marker.x).toBe(100);
    expect(marker.dateLabel).toBe("Sep 2026");
  });

  it("stays at the right edge when today is after the last price date (market closed)", () => {
    const model = spyModel(makeHistory(), "6M", "2026-09-20");
    const { points } = model.lines[0];
    expect(model.createdMarker!.x).toBe(100);
    expect(points[points.length - 1].x).toBeLessThan(100);
  });

  it("sits at the creation date when it falls inside the window", () => {
    const marker = spyModel(makeHistory(), "6M", "2026-06-15").createdMarker!;
    expect(marker.x).toBeCloseTo((89 / 184) * 100, 1);
    expect(marker.dateLabel).toBe("Jun 2026");
  });

  it("is hidden when the portfolio was created before the window starts", () => {
    expect(spyModel(makeHistory(), "6M", "2020-01-01").createdMarker).toBeNull();
  });

  it("is shown on a longer range that reaches back to the creation date", () => {
    expect(spyModel(makeHistory(), "10Y", "2020-01-01").createdMarker!.dateLabel).toBe("Jan 2020");
  });
});

describe("buildChartModel with several series", () => {
  const spy = makeHistory(); // +4.4% over the last six months
  // Flat at 100, then climbing 20 a week through the six-month window: +520%.
  const portfolio = weekly((i) => (i < 496 ? 100 : 100 + (i - 496) * 20));

  const both = () =>
    buildChartModel(
      [
        { id: "portfolio", history: portfolio },
        { id: "spy", history: spy },
      ],
      "6M",
      LAST_DATE,
    )!;

  it("draws one line per series, in the order given", () => {
    expect(both().lines.map((line) => line.id)).toEqual(["portfolio", "spy"]);
  });

  it("measures each line's return from its own first value", () => {
    const [portfolioLine, spyLine] = both().lines;
    expect(portfolioLine.totalReturn).toBeCloseTo(520, 6);
    expect(spyLine.totalReturn).toBeCloseTo((622 / 596 - 1) * 100, 6);
  });

  it("uses one y axis that fits every line", () => {
    const model = both();
    const [portfolioLine, spyLine] = model.lines;
    const ys = model.lines.flatMap((line) => line.points.map((p) => p.y));

    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
    expect(portfolioLine.points[portfolioLine.points.length - 1].y).toBeLessThan(spyLine.points[spyLine.points.length - 1].y);
    expect(Math.max(...model.yTicks.map((tick) => Number.parseFloat(tick.label)))).toBeGreaterThanOrEqual(400);
  });

  it("starts every line on the 0% gridline", () => {
    const model = both();
    const baseline = model.yTicks.find((tick) => tick.label === "0%")!;
    for (const line of model.lines) expect(line.points[0].y).toBeCloseTo(baseline.y, 6);
  });

  it("puts the lines on one shared time axis", () => {
    const [portfolioLine, spyLine] = both().lines;
    expect(portfolioLine.points.map((p) => p.x)).toEqual(spyLine.points.map((p) => p.x));
  });

  it("starts a line whose early values were filled with zero at its first positive value", () => {
    const lateStarter = weekly((i) => (i < 510 ? 0 : 200 + (i - 510)));
    const [lateLine, spyLine] = buildChartModel(
      [
        { id: "portfolio", history: lateStarter },
        { id: "spy", history: spy },
      ],
      "6M",
      LAST_DATE,
    )!.lines;

    expect(lateLine.points[0].x).toBeGreaterThan(spyLine.points[0].x);
    expect(lateLine.totalReturn).toBeCloseTo((212 / 200 - 1) * 100, 6);
  });

  it("leaves out a series with fewer than two usable points and still draws the others", () => {
    const model = buildChartModel(
      [
        { id: "portfolio", history: { dates: [LAST_DATE], closes: [100] } },
        { id: "spy", history: spy },
      ],
      "6M",
      LAST_DATE,
    )!;
    expect(model.lines.map((line) => line.id)).toEqual(["spy"]);
  });

  it("leaves out a series that never has a positive value", () => {
    const model = buildChartModel(
      [
        { id: "portfolio", history: weekly(() => 0) },
        { id: "spy", history: spy },
      ],
      "6M",
      LAST_DATE,
    )!;
    expect(model.lines.map((line) => line.id)).toEqual(["spy"]);
  });

  it("ends the window at the newest date of any series", () => {
    const addDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * DAY_MS).toISOString().slice(0, 10);
    const newer: PriceHistory = { dates: spy.dates.map((date) => addDays(date, 7)), closes: spy.closes };
    const [newerLine, spyLine] = buildChartModel(
      [
        { id: "portfolio", history: newer },
        { id: "spy", history: spy },
      ],
      "6M",
      LAST_DATE,
    )!.lines;

    expect(newerLine.points[newerLine.points.length - 1].x).toBe(100);
    expect(spyLine.points[spyLine.points.length - 1].x).toBeLessThan(100);
  });

  it("returns null when no series has anything to draw", () => {
    expect(buildChartModel([], "6M", LAST_DATE)).toBeNull();
    expect(buildChartModel([{ id: "portfolio", history: { dates: [], closes: [] } }], "6M", LAST_DATE)).toBeNull();
  });
});
