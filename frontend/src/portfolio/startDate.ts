import { todayIso } from "./returnsChart";

/** How far back a portfolio's start date may be. It matches the ten years of prices the app loads. */
export const MAX_LOOKBACK_YEARS = 10;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Returns whether a string is a real calendar date written as YYYY-MM-DD (not 2026-02-30). */
function isCalendarDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // A month such as 13 gives an invalid date, and a day such as 30 February rolls over into March.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * Returns the earliest allowed start date: the same calendar day ten years before `today`.
 * 29 February has no counterpart in a non-leap year, so it becomes the 28th, matching the backend.
 *
 * @param today The current date as YYYY-MM-DD.
 */
export function earliestStartDate(today: string = todayIso()): string {
  const [year, month, day] = today.split("-").map(Number);
  const earlier = new Date(Date.UTC(year - MAX_LOOKBACK_YEARS, month - 1, day));
  if (earlier.getUTCMonth() !== month - 1) earlier.setUTCDate(0);
  return earlier.toISOString().slice(0, 10);
}

/**
 * Returns the start date to use for a saved or chosen value.
 *
 * The default is null, meaning "today", so it never goes stale. That is what today itself, a future
 * date, and anything that is not a real date give. A date older than the ten year window (which moves
 * on every day) becomes the earliest allowed date. Anything else is kept.
 *
 * @param value A saved or chosen value.
 * @param today The current date as YYYY-MM-DD.
 */
export function normalizeStartDate(value: string | null | undefined, today: string = todayIso()): string | null {
  if (!value || !isCalendarDate(value) || value >= today) return null;
  const earliest = earliestStartDate(today);
  return value < earliest ? earliest : value;
}

/**
 * Returns whether a value can be the portfolio's start date: a real YYYY-MM-DD date from ten years ago
 * up to today.
 *
 * @param value The text to check, typically from a date input.
 * @param today The current date as YYYY-MM-DD.
 */
export function isValidStartDate(value: string, today: string = todayIso()): boolean {
  return isCalendarDate(value) && value >= earliestStartDate(today) && value <= today;
}
