// Tests for the Current Portfolio section: start-date prices are requested only when needed, and the cards show them.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loadStartPrices } = vi.hoisted(() => ({ loadStartPrices: vi.fn() }));
vi.mock("../portfolio/loadStartPrices", () => ({ loadStartPrices }));
vi.mock("../api", () => ({ getQuote: vi.fn() }));

import CurrentPortfolio from "../components/Portfolio/CurrentPortfolio";
import { Security } from "../portfolio/domain";
import { usePortfolioStore } from "../portfolio/store";
import { PRICING_DEBOUNCE_MS } from "../portfolio/useStartPricing";

const DATE = "2024-03-18";
// AAPL: 100 -> 150, up. TSLA: 250 -> 200, down.
const PRICES = {
  AAPL: { startDate: DATE, startPrice: 100, latestDate: "2026-09-18", latestPrice: 150 },
  TSLA: { startDate: DATE, startPrice: 250, latestDate: "2026-09-18", latestPrice: 200 },
};

function holding(ticker: string, quantity: number, livePrice: number | null) {
  return new Security({ id: ticker, ticker, quantity, costBasis: quantity * 10, category: "Tech", livePrice });
}

const AAPL = holding("AAPL", 10, 150);
const TSLA = holding("TSLA", 5, 200);

function setStore(securities: Security[], startDate: string | null = null) {
  act(() => usePortfolioStore.setState({ securities, startDate }));
}

/** Waits long enough for the debounce to fire, inside act so the resulting updates are flushed. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, PRICING_DEBOUNCE_MS + 100));
  });
}

beforeEach(() => {
  setStore([], null);
  loadStartPrices.mockReset();
  loadStartPrices.mockImplementation(async (_tickers: string[], _date: string, onData: (prices: unknown) => void) => {
    await Promise.resolve();
    onData(PRICES);
  });
});

afterEach(() => {
  setStore([], null);
});

describe("CurrentPortfolio with the default start date (today)", () => {
  it("asks for no prices, and shows no movement in the muted color", () => {
    setStore([AAPL, TSLA]);
    render(<CurrentPortfolio />);

    expect(loadStartPrices).not.toHaveBeenCalled();
    const flat = screen.getAllByText("$0 (0.0%)");
    expect(flat).toHaveLength(2);
    flat.forEach((el) => expect(el).toHaveClass("muted"));
  });
});

describe("CurrentPortfolio with a chosen start date", () => {
  it("asks for the tickers' prices on that date, once", async () => {
    setStore([TSLA, AAPL], DATE);
    render(<CurrentPortfolio />);
    await screen.findByText("+$500 (+50.0%)");

    expect(loadStartPrices).toHaveBeenCalledTimes(1);
    expect(loadStartPrices).toHaveBeenCalledWith(["AAPL", "TSLA"], DATE, expect.any(Function));
  });

  it("colors a gain green and a loss red, from the price on the start date to the current price", async () => {
    setStore([AAPL, TSLA], DATE);
    render(<CurrentPortfolio />);

    expect(await screen.findByText("+$500 (+50.0%)")).toHaveClass("positive");
    expect(screen.getByText("-$250 (-20.0%)")).toHaveClass("negative");
  });

  it("shows dashes, explained, while the prices load", () => {
    loadStartPrices.mockImplementation(() => new Promise(() => {}));
    setStore([AAPL, TSLA], DATE);
    render(<CurrentPortfolio />);

    expect(screen.getAllByTitle("Loading prices…")).toHaveLength(4);
  });

  it("shows dashes, explained, when the prices cannot be loaded", async () => {
    loadStartPrices.mockRejectedValue(new Error("502"));
    setStore([AAPL, TSLA], DATE);
    render(<CurrentPortfolio />);

    expect(await screen.findAllByTitle("Couldn't load prices for this date.")).toHaveLength(4);
  });

  it("asks for nothing when there are no holdings", () => {
    setStore([], DATE);
    render(<CurrentPortfolio />);

    expect(loadStartPrices).not.toHaveBeenCalled();
  });
});

describe("CurrentPortfolio when things change", () => {
  it("does not ask again when only a quantity or a live price changes, but updates the numbers", async () => {
    setStore([AAPL, TSLA], DATE);
    render(<CurrentPortfolio />);
    await screen.findByText("+$500 (+50.0%)");

    setStore([holding("AAPL", 20, 160), TSLA], DATE);
    await settle();

    expect(loadStartPrices).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/\+\$1\.2K \(\+60\.0%\)/)).toHaveClass("positive");
  });

  it("asks again when a ticker is added", async () => {
    setStore([AAPL], DATE);
    render(<CurrentPortfolio />);
    await screen.findByText("+$500 (+50.0%)");

    setStore([AAPL, TSLA], DATE);
    await settle();

    expect(loadStartPrices).toHaveBeenCalledTimes(2);
    expect(loadStartPrices).toHaveBeenLastCalledWith(["AAPL", "TSLA"], DATE, expect.any(Function));
  });

  it("waits for the date to settle, so picking through dates sends one request, for the last date", async () => {
    setStore([AAPL, TSLA], DATE);
    render(<CurrentPortfolio />);
    await screen.findByText("+$500 (+50.0%)");

    act(() => {
      usePortfolioStore.getState().setStartDate("2024-03-19");
      usePortfolioStore.getState().setStartDate("2024-03-20");
    });
    expect(loadStartPrices).toHaveBeenCalledTimes(1);

    await settle();

    expect(loadStartPrices).toHaveBeenCalledTimes(2);
    expect(loadStartPrices).toHaveBeenLastCalledWith(["AAPL", "TSLA"], "2024-03-20", expect.any(Function));
  });

  it("does not show the old date's profit or loss while the new date's prices load", async () => {
    setStore([AAPL, TSLA], DATE);
    render(<CurrentPortfolio />);
    await screen.findByText("+$500 (+50.0%)");

    loadStartPrices.mockImplementation(() => new Promise(() => {}));
    act(() => usePortfolioStore.getState().setStartDate("2024-03-19"));

    expect(screen.queryByText("+$500 (+50.0%)")).not.toBeInTheDocument();
    expect(screen.getAllByTitle("Loading prices…")).toHaveLength(4);
  });

  it("goes back to no movement, with no request, when the date is reset to today", async () => {
    setStore([AAPL, TSLA], DATE);
    render(<CurrentPortfolio />);
    await screen.findByText("+$500 (+50.0%)");
    loadStartPrices.mockClear();

    act(() => usePortfolioStore.getState().setStartDate(null));
    await settle();

    expect(loadStartPrices).not.toHaveBeenCalled();
    expect(screen.getAllByText("$0 (0.0%)")).toHaveLength(2);
  });
});
