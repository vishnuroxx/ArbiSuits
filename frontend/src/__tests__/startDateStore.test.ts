// Tests for the start date in the portfolio store: what it accepts, and that it is saved.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { saveStartDate } = vi.hoisted(() => ({ saveStartDate: vi.fn() }));
vi.mock("../portfolio/persistence", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../portfolio/persistence")>()),
  saveStartDate,
}));

import { todayIso } from "../portfolio/returnsChart";
import { earliestStartDate } from "../portfolio/startDate";
import { usePortfolioStore } from "../portfolio/store";

const startDate = () => usePortfolioStore.getState().startDate;
const choose = (date: string | null) => usePortfolioStore.getState().setStartDate(date);

/** The date `days` from today, as YYYY-MM-DD. */
function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return todayIso(date);
}

beforeEach(() => {
  usePortfolioStore.setState({ startDate: null });
  saveStartDate.mockReset();
});

describe("portfolio store start date", () => {
  it("defaults to null, meaning today", () => {
    expect(startDate()).toBeNull();
  });

  it("keeps a chosen past date, and saves it", () => {
    choose("2024-03-18");
    expect(startDate()).toBe("2024-03-18");
    expect(saveStartDate).toHaveBeenCalledWith("2024-03-18");
  });

  it("goes back to the default when reset, and saves that", () => {
    choose("2024-03-18");
    choose(null);
    expect(startDate()).toBeNull();
    expect(saveStartDate).toHaveBeenLastCalledWith(null);
  });

  it("treats today as the default, so it never goes stale", () => {
    choose(todayIso());
    expect(startDate()).toBeNull();
  });

  it("does not keep a future date or something that is not a date", () => {
    choose(daysFromToday(1));
    expect(startDate()).toBeNull();
    choose("garbage");
    expect(startDate()).toBeNull();
  });

  it("moves a date older than ten years up to the earliest allowed one", () => {
    choose("2000-01-03");
    expect(startDate()).toBe(earliestStartDate());
  });
});
