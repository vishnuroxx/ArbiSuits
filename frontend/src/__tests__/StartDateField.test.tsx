// Tests for the start date field: its range, what it saves, and how it behaves while the user types.
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import StartDateField from "../components/Portfolio/StartDateField";
import { todayIso } from "../portfolio/returnsChart";
import { earliestStartDate } from "../portfolio/startDate";
import { usePortfolioStore } from "../portfolio/store";

const savedDate = () => usePortfolioStore.getState().startDate;
const input = () => screen.getByLabelText("Portfolio start date") as HTMLInputElement;
const type = (value: string) => fireEvent.change(input(), { target: { value } });

/** The date `days` from today, as YYYY-MM-DD. */
function daysFromToday(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return todayIso(date);
}

beforeEach(() => {
  act(() => usePortfolioStore.setState({ startDate: null }));
});

describe("StartDateField", () => {
  it("shows today by default, and allows dates from ten years ago up to today", () => {
    render(<StartDateField />);

    expect(input().value).toBe(todayIso());
    expect(input()).toHaveAttribute("min", earliestStartDate());
    expect(input()).toHaveAttribute("max", todayIso());
    expect(screen.queryByRole("button", { name: "Reset to today" })).not.toBeInTheDocument();
  });

  it("saves a valid date the user picks, and shows a reset button", () => {
    render(<StartDateField />);
    type("2024-03-18");

    expect(savedDate()).toBe("2024-03-18");
    expect(input().value).toBe("2024-03-18");
    expect(screen.getByRole("button", { name: "Reset to today" })).toBeInTheDocument();
  });

  it("accepts the earliest allowed date", () => {
    render(<StartDateField />);
    type(earliestStartDate());

    expect(savedDate()).toBe(earliestStartDate());
  });

  it.each([
    ["a date in the future", () => daysFromToday(1)],
    ["a date more than ten years ago", () => "2000-01-03"],
    ["a partly typed year", () => "0002-03-18"],
    ["a month that does not exist", () => "2024-13-01"],
    ["nothing (the user cleared a segment)", () => ""],
  ])("does not save %s", (_label, value) => {
    render(<StartDateField />);
    type("2024-03-18");
    type(value());

    expect(savedDate()).toBe("2024-03-18");
  });

  it("shows the saved date again when the field loses focus after an invalid entry", async () => {
    render(<StartDateField />);
    await userEvent.click(input());
    type("2024-03-18");
    type("2000-01-03");
    expect(input().value).toBe("2000-01-03");

    await userEvent.tab();

    expect(input().value).toBe("2024-03-18");
  });

  it("treats choosing today as the default, so it never goes stale", () => {
    render(<StartDateField />);
    type("2024-03-18");
    type(todayIso());

    expect(savedDate()).toBeNull();
    expect(screen.queryByRole("button", { name: "Reset to today" })).not.toBeInTheDocument();
  });

  it("goes back to today when reset", async () => {
    render(<StartDateField />);
    type("2024-03-18");

    await userEvent.click(screen.getByRole("button", { name: "Reset to today" }));

    expect(savedDate()).toBeNull();
    expect(input().value).toBe(todayIso());
  });

  it("shows a date that was already saved", () => {
    act(() => usePortfolioStore.setState({ startDate: "2023-06-01" }));
    render(<StartDateField />);

    expect(input().value).toBe("2023-06-01");
  });
});
