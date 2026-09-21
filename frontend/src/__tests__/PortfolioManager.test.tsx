// Tests for the portfolio page wiring: the chart's dotted "portfolio created" line follows the start date,
// and the chart says so while a new category split is only being previewed.
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { loadSpyHistory } = vi.hoisted(() => ({ loadSpyHistory: vi.fn() }));
const { loadPortfolioHistory } = vi.hoisted(() => ({ loadPortfolioHistory: vi.fn() }));
const { loadStartPrices } = vi.hoisted(() => ({ loadStartPrices: vi.fn() }));
const { savePortfolio } = vi.hoisted(() => ({ savePortfolio: vi.fn() }));
vi.mock("../portfolio/loadSpyHistory", () => ({ loadSpyHistory }));
vi.mock("../portfolio/loadPortfolioHistory", () => ({ loadPortfolioHistory }));
vi.mock("../portfolio/loadStartPrices", () => ({ loadStartPrices }));
vi.mock("../api", () => ({ getQuote: vi.fn() }));
vi.mock("../portfolio/persistence", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../portfolio/persistence")>()),
  savePortfolio,
}));

import PortfolioManager from "../components/Portfolio/PortfolioManager";
import { Security } from "../portfolio/domain";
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

describe("PortfolioManager previewing a new split", () => {
  const holding = (id: string, category: string, quantity: number, price: number) =>
    new Security({ id, ticker: id.toUpperCase(), quantity, costBasis: quantity * price, category, livePrice: price });

  const previewNote = () => screen.queryByRole("status");
  const drag = (category: string, percent: number) =>
    fireEvent.change(screen.getByLabelText(`${category} share`), { target: { value: String(percent) } });

  beforeEach(() => {
    // Stock 60% and Bond 40% of $10,000.
    act(() => usePortfolioStore.setState({ securities: [holding("aapl", "Stock", 60, 100), holding("bnd", "Bond", 40, 100)] }));
    loadPortfolioHistory.mockImplementation(async (_holdings: unknown, onData: (history: unknown) => void) => {
      await Promise.resolve();
      onData(spyHistory());
    });
    loadStartPrices.mockRejectedValue(new Error("offline"));
  });

  it("says the chart still shows the current holdings while a new split is being dragged", async () => {
    render(<PortfolioManager />);
    await screen.findByRole("img");
    expect(previewNote()).not.toBeInTheDocument();

    drag("Stock", 99);

    expect(previewNote()).toHaveTextContent("Previewing Stock 99% · Bond 1%");
    expect(previewNote()).toHaveTextContent("still shows your current holdings");
  });

  it("does not redraw or refetch the chart until Apply", async () => {
    render(<PortfolioManager />);
    await screen.findByRole("img");
    const requestsBefore = loadPortfolioHistory.mock.calls.length;

    drag("Stock", 99);

    expect(loadPortfolioHistory).toHaveBeenCalledTimes(requestsBefore);
  });

  it("takes the note away when the slider is put back where it started", async () => {
    render(<PortfolioManager />);
    await screen.findByRole("img");

    drag("Stock", 99);
    drag("Stock", 60);

    expect(previewNote()).not.toBeInTheDocument();
  });

  it("takes the note away on Reset", async () => {
    render(<PortfolioManager />);
    await screen.findByRole("img");
    drag("Stock", 99);

    await userEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(previewNote()).not.toBeInTheDocument();
  });

  it("takes the note away on Apply, and the chart is then loaded for the new quantities", async () => {
    render(<PortfolioManager />);
    await screen.findByRole("img");
    const requestsBefore = loadPortfolioHistory.mock.calls.length;
    drag("Stock", 99);

    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(previewNote()).not.toBeInTheDocument();
    expect(loadPortfolioHistory).toHaveBeenCalledTimes(requestsBefore + 1);
    const holdings = loadPortfolioHistory.mock.calls.at(-1)![0] as { ticker: string; quantity: number }[];
    expect(holdings.find((h) => h.ticker === "AAPL")!.quantity).toBeCloseTo(99, 3);
    expect(holdings.find((h) => h.ticker === "BND")!.quantity).toBeCloseTo(1, 3);
  });
});
