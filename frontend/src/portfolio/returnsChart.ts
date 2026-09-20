import type { PriceHistory } from "./priceHistory";

export type RangeKey = "6M" | "1Y" | "5Y" | "10Y";

export interface RangeOption {
  key: RangeKey;
  months: number;
  description: string;
}

export const RANGE_OPTIONS: readonly RangeOption[] = [
  { key: "6M", months: 6, description: "last 6 months" },
  { key: "1Y", months: 12, description: "last year" },
  { key: "5Y", months: 60, description: "last 5 years" },
  { key: "10Y", months: 120, description: "last 10 years" },
];

export const DEFAULT_RANGE: RangeKey = "6M";

/** A point on the plot, in percent of its width and height. y = 0 is the top edge. */
export interface ChartPoint {
  x: number;
  y: number;
}

export interface YTick {
  y: number;
  label: string;
}

export interface XTick {
  x: number;
  label: string;
}

export interface CreatedMarker {
  x: number;
  dateLabel: string;
}

/** One graph to draw: an id that names it (its color and label follow from it) and its points. */
export interface ChartSeries {
  id: string;
  history: PriceHistory;
}

export interface ChartLine {
  id: string;
  points: ChartPoint[];
  /** Percent change from the line's first value in the window to its last. */
  totalReturn: number;
}

export interface ChartModel {
  lines: ChartLine[];
  yTicks: YTick[];
  xTicks: XTick[];
  /** Null when the portfolio was created before the visible window starts. */
  createdMarker: CreatedMarker | null;
}

interface TickRule {
  unit: "month" | "year";
  every: number;
}

const TICK_RULES: Record<RangeKey, TickRule> = {
  "6M": { unit: "month", every: 1 },
  "1Y": { unit: "month", every: 2 },
  "5Y": { unit: "year", every: 1 },
  "10Y": { unit: "year", every: 2 },
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const Y_TICK_TARGET = 5;
const Y_PADDING = 0.06;
const STEP_MULTIPLIERS = [1, 2, 5];
const EPSILON = 1e-9;

/** Returns the UTC midnight timestamp of a YYYY-MM-DD date. */
function parseIsoDate(iso: string): number {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

/** Returns today's local calendar date as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Shifts a UTC timestamp by whole months, clamping the day (31 Aug minus 6 months is 28 Feb). */
function shiftMonths(timestamp: number, delta: number): number {
  const date = new Date(timestamp);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0) ).getUTCDate();
  return Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), Math.min(date.getUTCDate(), lastDay));
}

function roundFloat(value: number): number {
  return Number(value.toPrecision(12));
}

/** Returns how many multiples of `step` fall inside [low, high]. */
function countTicks(low: number, high: number, step: number): number {
  return Math.floor(high / step + EPSILON) - Math.ceil(low / step - EPSILON) + 1;
}

/** Picks the round step (1, 2 or 5 times a power of ten) that puts closest to `target` ticks in the range. */
function pickStep(low: number, high: number, target: number): number {
  const exponent = Math.floor(Math.log10((high - low) / target));
  const candidates = [exponent - 1, exponent, exponent + 1].flatMap((e) =>
    STEP_MULTIPLIERS.map((multiplier) => multiplier * 10 ** e),
  );
  const gap = (step: number) => Math.abs(countTicks(low, high, step) - target);
  return candidates.reduce((best, step) => (gap(step) < gap(best) || (gap(step) === gap(best) && step < best) ? step : best));
}

/** Returns round, evenly spaced values that lie inside [min, max], aiming for about `targetCount` of them. */
export function niceTicks(min: number, max: number, targetCount = Y_TICK_TARGET): number[] {
  const [low, high] = min === max ? [min - 1, max + 1] : [min, max];
  const step = pickStep(low, high, targetCount);
  const first = Math.ceil(low / step - EPSILON);
  return Array.from({ length: countTicks(low, high, step) }, (_, i) => roundFloat((first + i) * step));
}

/** Returns a percent as text with an explicit sign, e.g. "+8.2%" or "-3.0%". Zero has no sign. */
export function formatSignedPercent(value: number, decimals = 0): string {
  const rounded = Number(value.toFixed(decimals));
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(decimals)}%`;
}

/** Returns how many decimals the given tick values need so that each label is exact. */
function tickDecimals(values: number[]): number {
  return Math.max(0, ...values.map((value) => (String(value).split(".")[1] ?? "").length));
}

/** Returns each close as a percent change from the first close. */
function toReturns(closes: number[]): number[] {
  const base = closes[0];
  return closes.map((close) => (close / base - 1) * 100);
}

/** Returns the first day of every month between start and end (inclusive), oldest first. */
function monthStartsBetween(start: number, end: number): number[] {
  const first = new Date(start);
  const monthStarts: number[] = [];
  for (let t = Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), 1); t <= end; t = shiftMonths(t, 1)) {
    if (t >= start) monthStarts.push(t);
  }
  return monthStarts;
}

function isTickMonth(rule: TickRule, year: number, month: number): boolean {
  return rule.unit === "month" ? month % rule.every === 0 : month === 0 && year % rule.every === 0;
}

function timeTickLabel(rule: TickRule, year: number, month: number): string {
  return rule.unit === "year" || month === 0 ? String(year) : MONTH_NAMES[month];
}

function buildXTicks(range: RangeKey, start: number, end: number): XTick[] {
  const rule = TICK_RULES[range];
  const toX = (t: number) => ((t - start) / (end - start)) * 100;
  return monthStartsBetween(start, end).flatMap((monthStart) => {
    const date = new Date(monthStart);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    return isTickMonth(rule, year, month) ? [{ x: toX(monthStart), label: timeTickLabel(rule, year, month) }] : [];
  });
}

function buildYAxis(returns: number[]): { ticks: YTick[]; toY: (value: number) => number } {
  const min = Math.min(0, ...returns);
  const max = Math.max(0, ...returns);
  const padding = (max - min || 2) * Y_PADDING;
  const low = min - padding;
  const high = max + padding;
  const values = niceTicks(low, high);
  const decimals = tickDecimals(values);
  const toY = (value: number) => ((high - value) / (high - low)) * 100;
  return {
    ticks: values.map((value) => ({ y: toY(value), label: formatSignedPercent(value, decimals) })),
    toY,
  };
}

function buildCreatedMarker(created: number, start: number, end: number): CreatedMarker | null {
  if (created < start) return null;
  const date = new Date(created);
  return {
    x: ((created - start) / (end - start)) * 100,
    dateLabel: `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`,
  };
}

/**
 * Returns a series' timestamps and its percent returns inside the window, measured from its first
 * positive value, or null if fewer than two points remain.
 *
 * A value of 0 is a filled-in gap (see combine_holdings in the backend) and a return cannot be measured
 * from zero, so the line starts at its first positive value.
 */
function returnsInWindow(history: PriceHistory, start: number): { times: number[]; returns: number[] } | null {
  const times = history.dates.map(parseIsoDate);
  const first = times.findIndex((t, i) => t >= start && history.closes[i] > 0);
  if (first < 0 || times.length - first < 2) return null;
  return { times: times.slice(first), returns: toReturns(history.closes.slice(first)) };
}

/**
 * Returns everything the chart draws for one time range, or null if no series has two points to draw.
 *
 * All lines share one time axis and one y axis. The window ends on the later of the newest price date
 * and `createdAt`, so a portfolio created today sits at the right edge even when the market is closed.
 * Each line's returns are measured from its own first value in the window.
 *
 * @param series The graphs to draw, each with dates as YYYY-MM-DD, oldest first.
 * @param range The time range to show.
 * @param createdAt The date the portfolio was created, as YYYY-MM-DD.
 */
export function buildChartModel(series: ChartSeries[], range: RangeKey, createdAt: string): ChartModel | null {
  const created = parseIsoDate(createdAt);
  const lastDates = series.flatMap(({ history }) => history.dates.slice(-1));
  const end = Math.max(created, ...lastDates.map(parseIsoDate));
  const months = RANGE_OPTIONS.find((option) => option.key === range)?.months ?? 0;
  const start = shiftMonths(end, -months);

  const visible = series.flatMap(({ id, history }) => {
    const inWindow = returnsInWindow(history, start);
    return inWindow ? [{ id, ...inWindow }] : [];
  });
  if (visible.length === 0) return null;

  const { ticks, toY } = buildYAxis(visible.flatMap(({ returns }) => returns));
  return {
    lines: visible.map(({ id, times, returns }) => ({
      id,
      points: times.map((t, i) => ({ x: ((t - start) / (end - start)) * 100, y: toY(returns[i]) })),
      totalReturn: returns[returns.length - 1],
    })),
    yTicks: ticks,
    xTicks: buildXTicks(range, start, end),
    createdMarker: buildCreatedMarker(created, start, end),
  };
}
