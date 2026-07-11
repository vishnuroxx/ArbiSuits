// Tests for the Screener: rendering, search/filter, ticker selection, and the on-mount fetch.
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getScreenerData } = vi.hoisted(() => ({ getScreenerData: vi.fn() }));
vi.mock("../api", () => ({ getScreenerData }));

import Screener from "../components/Screener";

const rows = [
  { ticker_id: "AAPL", company_name: "Apple", margin_of_safety: 0.5 },
  { ticker_id: "MSFT", company_name: "Microsoft", margin_of_safety: 0.3 },
];

function renderScreener(props = {}) {
  const defaults = {
    screenerData: rows,
    setScreenerData: vi.fn(),
    setScreener: vi.fn(),
    toSpin: false,
    ticker: "",
    setTicker: vi.fn(),
  };
  const merged = { ...defaults, ...props };
  render(<Screener {...merged} />);
  return merged;
}

beforeEach(() => {
  getScreenerData.mockReset();
});

describe("Screener", () => {
  it("renders all rows", () => {
    renderScreener();
    expect(screen.getByText("AAPL")).toBeInTheDocument();
    expect(screen.getByText("Microsoft")).toBeInTheDocument();
  });

  it("filters by company name", async () => {
    renderScreener();
    await userEvent.type(screen.getByLabelText("Search screener"), "app");
    expect(screen.getByText("Apple")).toBeInTheDocument();
    expect(screen.queryByText("Microsoft")).not.toBeInTheDocument();
  });

  it("filters by ticker symbol", async () => {
    renderScreener();
    await userEvent.type(screen.getByLabelText("Search screener"), "msft");
    expect(screen.getByText("Microsoft")).toBeInTheDocument();
    expect(screen.queryByText("Apple")).not.toBeInTheDocument();
  });

  it("shows an empty state when nothing matches", async () => {
    renderScreener();
    await userEvent.type(screen.getByLabelText("Search screener"), "zzz");
    expect(screen.getByText(/No matches/)).toBeInTheDocument();
  });

  it("clears the search with the clear button", async () => {
    renderScreener();
    const search = screen.getByLabelText("Search screener");
    await userEvent.type(search, "msft");
    await userEvent.click(screen.getByLabelText("Clear search"));
    expect(screen.getByText("Apple")).toBeInTheDocument();
    expect(screen.getByText("Microsoft")).toBeInTheDocument();
  });

  it("selects a ticker when View Analysis is clicked", async () => {
    const { setTicker } = renderScreener();
    await userEvent.click(screen.getAllByRole("button", { name: "View Analysis" })[0]);
    expect(setTicker).toHaveBeenCalledWith("AAPL");
  });

  it("shows the spinner only on the stock being analysed", () => {
    renderScreener({ toSpin: true, ticker: "AAPL" });
    expect(screen.getAllByRole("button", { name: "View Analysis" })).toHaveLength(1);
  });

  it("keeps other stocks clickable while one is analysing", async () => {
    const { setTicker } = renderScreener({ toSpin: true, ticker: "AAPL" });
    // AAPL's button is the spinner; the remaining labelled button is MSFT's
    await userEvent.click(screen.getByRole("button", { name: "View Analysis" }));
    expect(setTicker).toHaveBeenCalledWith("MSFT");
  });

  it("fetches data on mount when none was passed in", async () => {
    getScreenerData.mockResolvedValue(rows);
    const { setScreenerData } = renderScreener({ screenerData: null });
    await waitFor(() => expect(getScreenerData).toHaveBeenCalled());
    expect(setScreenerData).toHaveBeenCalledWith(rows);
  });
});
