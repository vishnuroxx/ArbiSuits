// Tests for the portfolio page wiring: the chart's dotted "portfolio created" line follows the start date.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { loadSpyHistory } = vi.hoisted(() => ({ loadSpyHistory: vi.fn() }));
const { loadPortfolioHistory } = vi.hoisted(() => ({ loadPortfolioHistory: vi.fn() }));
const { loadStartPrices } = vi.hoisted(() => ({ loadStartPrices: vi.fn() }));
vi.mock("../portfolio/loadSpyHistory", () => ({ loadSpyHistory }));
vi.mock("../portfolio/loadPortfolioHistory", () => ({ loadPortfolioHistory }));
vi.mock("../portfolio/loadStartPrices", () => ({ loadStartPrices }));
vi.mock("../api", () => ({ getQuote: vi.fn() }));

import PortfolioManager from "../components/Portfolio/PortfolioManager";
import { usePortfolioStore } from "../portfolio/store";

const DAY_MS = 86_400_000;

/** Weekly points for ten years ending 2026-09-18, rising by 1 each week. */
function spyHistory() {
  const end = Date.UTC(2026, 8, 18);
  const dates: string[] = [];
  const closes: number[] = [];
  for (let k = 522; k >= 0; k--) {
    dates.push(new Date(end - k * 7 * DAY_MS).toISOString().slice(0, 10));
    closes.push(100 + (522 - k));
  }
  return { dates, closes };
}

const chooseDate = (date: string | null) => act(() => usePortfolioStore.getState().setStartDate(date));

beforeAll(() => {
  // jsdom has no ResizeObserver, and the page uses one to match the two columns' heights.
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 8, 18, 12)); // Friday 18 September 2026, the last day in the fixture
  act(() => usePortfolioStore.setState({ securities: [], startDate: null }));
  loadSpyHistory.mockReset();
  loadSpyHistory.mockImplementation(async (onData: (history: unknown) => void) => {
    await Promise.resolve();
    onData(spyHistory());
  });
  loadPortfolioHistory.mockReset();
  loadStartPrices.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  act(() => usePortfolioStore.setState({ securities: [], startDate: null }));
});

describe("PortfolioManager start date and chart", () => {
  it("puts the dotted line at today, at the right edge, by default", async () => {
    render(<PortfolioManager />);

    const label = await screen.findByText(/portfolio created · Sep 2026/);
    expect(label).toHaveStyle({ left: "100%" });
  });

  it("moves the dotted line to the chosen start date", async () => {
    render(<PortfolioManager />);
    await screen.findByText(/portfolio created · Sep 2026/);

    chooseDate("2026-07-10");

    const label = await screen.findByText(/portfolio created · Jul 2026/);
    const left = Number.parseFloat(label.style.left);
    expect(left).toBeGreaterThan(60);
    expect(left).toBeLessThan(64);
    expect(screen.queryByText(/portfolio created · Sep 2026/)).not.toBeInTheDocument();
  });

  it("moves the dotted line back to the right edge when the date is reset", async () => {
    render(<PortfolioManager />);
    await screen.findByText(/portfolio created · Sep 2026/);
    chooseDate("2026-07-10");
    await screen.findByText(/portfolio created · Jul 2026/);

    chooseDate(null);

    expect(await screen.findByText(/portfolio created · Sep 2026/)).toHaveStyle({ left: "100%" });
  });

  it("hides the dotted line when the start date is before the chart's window, and shows it on a longer range", async () => {
    render(<PortfolioManager />);
    await screen.findByText(/portfolio created · Sep 2026/);

    chooseDate("2024-03-18");
    expect(screen.queryByText(/portfolio created/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "10Y" }));
    expect(await screen.findByText(/portfolio created · Mar 2024/)).toBeInTheDocument();
  });

  it("offers the start date field on the page", async () => {
    render(<PortfolioManager />);
    await screen.findByRole("img");

    expect(screen.getByLabelText("Portfolio start date")).toHaveValue("2026-09-18");
  });
});
