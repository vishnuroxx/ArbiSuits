// Tests for the Analysis chart card: range switching, axes, the created marker, and the portfolio line beside the S&P 500.
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loadSpyHistory } = vi.hoisted(() => ({ loadSpyHistory: vi.fn() }));
const { loadPortfolioHistory } = vi.hoisted(() => ({ loadPortfolioHistory: vi.fn() }));
vi.mock("../portfolio/loadSpyHistory", () => ({ loadSpyHistory }));
vi.mock("../portfolio/loadPortfolioHistory", () => ({ loadPortfolioHistory }));

import StockGraphReturns from "../components/Portfolio/StockGraphReturns";
import { Security } from "../portfolio/domain";
import { usePortfolioStore } from "../portfolio/store";

const DAY_MS = 86_400_000;

/** Weekly points for ten years ending 2026-09-18, oldest first. `closeAt(i)` is the value i weeks after the first. */
function weekly(closeAt: (i: number) => number) {
  const end = Date.UTC(2026, 8, 18);
  const dates: string[] = [];
  const closes: number[] = [];
  for (let k = 522; k >= 0; k--) {
    dates.push(new Date(end - k * 7 * DAY_MS).toISOString().slice(0, 10));
    closes.push(closeAt(522 - k));
  }
  return { dates, closes };
}

/** Rising by 1 each week from `base`. */
const spyHistory = (base = 100) => weekly((i) => base + i);
/** A portfolio worth more than the S&P 500 line, so the two lines are distinguishable. */
const portfolioHistory = () => weekly((i) => 1000 + i * 10);

function security(ticker: string, quantity: number, livePrice: number | null = null) {
  return new Security({ id: `${ticker}-${quantity}`, ticker, quantity, costBasis: quantity * 100, category: "Stocks", livePrice });
}

function setHoldings(...securities: Security[]) {
  act(() => usePortfolioStore.setState({ securities }));
}

beforeEach(() => {
  usePortfolioStore.setState({ securities: [] });
  loadSpyHistory.mockReset();
  loadSpyHistory.mockImplementation(async (onData: (history: unknown) => void) => {
    await Promise.resolve(); // a real fetch is never instant
    onData(spyHistory());
  });
  loadPortfolioHistory.mockReset();
  loadPortfolioHistory.mockImplementation(async (_holdings: unknown, onData: (history: unknown) => void) => {
    await Promise.resolve();
    onData(portfolioHistory());
  });
});

afterEach(() => {
  vi.useRealTimers();
  // The component is still mounted here (cleanup runs after this hook), so the reset must be wrapped in act.
  act(() => usePortfolioStore.setState({ securities: [] }));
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

describe("StockGraphReturns portfolio line", () => {
  it("does not request a portfolio history when there are no holdings", async () => {
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByRole("img");

    expect(loadPortfolioHistory).not.toHaveBeenCalled();
    expect(screen.queryByText("Your portfolio")).not.toBeInTheDocument();
  });

  it("requests the history of the current holdings, merged and sorted by ticker", async () => {
    setHoldings(security("TSLA", 5), security("aapl", 4), security("AAPL", 6));
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByRole("img");

    expect(loadPortfolioHistory).toHaveBeenCalledTimes(1);
    expect(loadPortfolioHistory.mock.calls[0][0]).toEqual([
      { ticker: "AAPL", quantity: 10 },
      { ticker: "TSLA", quantity: 5 },
    ]);
  });

  it("draws the portfolio line in its own color beside the S&P 500 and names both", async () => {
    setHoldings(security("AAPL", 10));
    const { container } = render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByRole("img", { name: /Your portfolio vs\. the S&P 500/ });

    expect(screen.getByText("Your portfolio vs. the S&P 500 · last 6 months")).toBeInTheDocument();
    expect(screen.getByText("Your portfolio")).toBeInTheDocument();
    expect(screen.getByText("S&P 500")).toBeInTheDocument();
    expect(screen.getAllByText(/^[+-]\d+\.\d%$/, { selector: "strong" })).toHaveLength(2);
    expect(container.querySelectorAll("polyline.returns-line")).toHaveLength(2);
    expect(container.querySelector("polyline.returns-line.is-portfolio")).not.toBeNull();
    expect(container.querySelector("polyline.returns-line.is-spy")).not.toBeNull();
    expect(container.querySelector(".stock-graph-legend-dot.is-portfolio")).not.toBeNull();
  });

  it("shows the S&P 500 while the portfolio is still loading", async () => {
    loadPortfolioHistory.mockImplementation(() => new Promise(() => {}));
    setHoldings(security("AAPL", 10));
    render(<StockGraphReturns createdAt="2026-09-18" />);

    expect(await screen.findByText("Loading your portfolio…")).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: /S&P 500/ })).toBeInTheDocument();
    expect(screen.queryByText("Your portfolio")).not.toBeInTheDocument();
  });

  it("explains that the portfolio could not be loaded, and keeps the S&P 500 line", async () => {
    loadPortfolioHistory.mockRejectedValue(new Error("502"));
    setHoldings(security("AAPL", 10));
    render(<StockGraphReturns createdAt="2026-09-18" />);

    expect(await screen.findByText("Couldn't load your portfolio history.")).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: /S&P 500/ })).toBeInTheDocument();
    expect(screen.queryByText("Your portfolio")).not.toBeInTheDocument();
  });

  it("says so when none of the holdings has any price history", async () => {
    loadPortfolioHistory.mockImplementation(async (_holdings: unknown, onData: (history: unknown) => void) => {
      onData({ dates: [], closes: [] });
    });
    setHoldings(security("ZZZZ", 3));
    render(<StockGraphReturns createdAt="2026-09-18" />);

    expect(await screen.findByText("No price history found for your holdings.")).toBeInTheDocument();
    expect(screen.queryByText("Your portfolio")).not.toBeInTheDocument();
  });

  it("loads a new portfolio line when the holdings change, and does not show the old one meanwhile", async () => {
    setHoldings(security("AAPL", 10));
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByText("Your portfolio");

    let deliverNew!: (history: unknown) => void;
    loadPortfolioHistory.mockImplementation((_holdings: unknown, onData: (history: unknown) => void) => {
      deliverNew = onData;
      return new Promise(() => {});
    });
    setHoldings(security("AAPL", 10), security("MSFT", 2));

    expect(loadPortfolioHistory).toHaveBeenCalledTimes(2);
    expect(loadPortfolioHistory.mock.calls[1][0]).toEqual([
      { ticker: "AAPL", quantity: 10 },
      { ticker: "MSFT", quantity: 2 },
    ]);
    expect(screen.queryByText("Your portfolio")).not.toBeInTheDocument();

    act(() => deliverNew(portfolioHistory()));
    expect(await screen.findByText("Your portfolio")).toBeInTheDocument();
  });

  it("does not reload the portfolio line when only a live price changes", async () => {
    setHoldings(security("AAPL", 10, null));
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByText("Your portfolio");

    setHoldings(security("AAPL", 10, 187.5));

    expect(loadPortfolioHistory).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Your portfolio")).toBeInTheDocument();
  });

  it("drops the portfolio line when the last holding is removed", async () => {
    setHoldings(security("AAPL", 10));
    render(<StockGraphReturns createdAt="2026-09-18" />);
    await screen.findByText("Your portfolio");

    setHoldings();

    expect(screen.queryByText("Your portfolio")).not.toBeInTheDocument();
    expect(screen.getByText("S&P 500 · last 6 months")).toBeInTheDocument();
  });
});
