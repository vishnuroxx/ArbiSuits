// Tests for the S&P 500 chart card: default range, range switching, axes, and the portfolio-created marker.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loadSpyHistory } = vi.hoisted(() => ({ loadSpyHistory: vi.fn() }));
vi.mock("../portfolio/loadSpyHistory", () => ({ loadSpyHistory }));

import StockGraphReturns from "../components/Portfolio/StockGraphReturns";

const DAY_MS = 86_400_000;

/** Weekly closes for ten years ending 2026-09-18, oldest first, rising by 1 each week from `base`. */
function spyHistory(base = 100) {
  const end = Date.UTC(2026, 8, 18);
  const dates: string[] = [];
  const closes: number[] = [];
  for (let k = 522; k >= 0; k--) {
    dates.push(new Date(end - k * 7 * DAY_MS).toISOString().slice(0, 10));
    closes.push(base + (522 - k));
  }
  return { dates, closes };
}

beforeEach(() => {
  loadSpyHistory.mockReset();
  loadSpyHistory.mockImplementation(async (onData: (history: unknown) => void) => {
    await Promise.resolve(); // a real fetch is never instant
    onData(spyHistory());
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("StockGraphReturns", () => {
  it("shows a loading message until the history arrives", async () => {
    render(<StockGraphReturns createdAt="2026-09-18" />);
    expect(screen.getByText("Loading chart…")).toBeInTheDocument();
    await screen.findByRole("img");
  });

  it("offers 6M, 1Y, 5Y and 10Y, with 6M selected by default", async () => {
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByRole("img", { name: /last 6 months/ });

    const labels = screen.getAllByRole("button").map((b) => b.textContent);
    expect(labels).toEqual(["6M", "1Y", "5Y", "10Y"]);
    expect(screen.getByRole("button", { name: "6M" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "1Y" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("S&P 500 · last 6 months")).toBeInTheDocument();
  });

  it("switches the chart when a time frame is clicked", async () => {
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByRole("img", { name: /last 6 months/ });

    await userEvent.click(screen.getByRole("button", { name: "5Y" }));

    expect(screen.getByRole("button", { name: "5Y" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "6M" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("img", { name: /last 5 years/ })).toBeInTheDocument();
    expect(screen.getByText("S&P 500 · last 5 years")).toBeInTheDocument();
    expect(screen.getByText("2024")).toBeInTheDocument();
  });

  it("draws a percent axis with a 0% baseline and a date axis", async () => {
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByRole("img");

    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getByText("Apr")).toBeInTheDocument();
    expect(screen.getByText("Sep")).toBeInTheDocument();
  });

  it("shows the return for the selected window in the legend, signed", async () => {
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByRole("img");

    expect(screen.getByText(/^\+\d+\.\d%$/, { selector: "strong" })).toBeInTheDocument();
  });

  it("marks the portfolio-created date", async () => {
    render(<StockGraphReturns createdAt="2026-06-15" />);
    await screen.findByRole("img");

    expect(screen.getByText(/portfolio created · Jun 2026/)).toBeInTheDocument();
  });

  it("uses today as the portfolio-created date by default, at the right edge", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 8, 18, 12));

    render(<StockGraphReturns />);
    await screen.findByRole("img");

    const label = screen.getByText(/portfolio created · Sep 2026/);
    expect(label).toHaveStyle({ left: "100%" });
    expect(label).toHaveClass("is-end");
  });

  it("shows cached data straight away and updates the chart when refreshed data arrives", async () => {
    let deliver!: (history: unknown) => void;
    loadSpyHistory.mockImplementation((onData: (history: unknown) => void) => {
      deliver = onData;
      onData(spyHistory(100));
      return new Promise(() => {});
    });
    render(<StockGraphReturns createdAt="2026-09-18" />);

    expect(await screen.findByText("+4.4%", { selector: "strong" })).toBeInTheDocument();
    expect(screen.queryByText("Loading chart…")).not.toBeInTheDocument();

    act(() => deliver(spyHistory(1000)));

    expect(await screen.findByText("+1.7%", { selector: "strong" })).toBeInTheDocument();
  });

  it("shows an error message when the history cannot be loaded", async () => {
    loadSpyHistory.mockRejectedValue(new Error("network"));
    render(<StockGraphReturns createdAt="2026-09-18" />);

    expect(await screen.findByText("Couldn't load SPY price history.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});
