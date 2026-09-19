// Tests for AddSecurityPanel: input validation, category dedup, and quote-lookup error states.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getQuote } = vi.hoisted(() => ({ getQuote: vi.fn() }));
vi.mock("../api", () => ({ getQuote }));

import AddSecurityPanel from "../components/Portfolio/AddSecurityPanel";

function renderPanel(existingCategories: string[] = []) {
  const onSubmit = vi.fn();
  const onClose = vi.fn();
  render(<AddSecurityPanel existingCategories={existingCategories} onSubmit={onSubmit} onClose={onClose} />);
  return { onSubmit, onClose };
}

// Assumes exactly one existing category, which the picker pre-selects on mount.
// Ticker validity is checked on blur, so typing a ticker and tabbing away confirms it before quantity/price entry.
async function fillValidForm() {
  await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
  await userEvent.tab();
  await screen.findByText("✓ Valid");
  await userEvent.type(screen.getByLabelText("Quantity"), "10");
  await userEvent.clear(screen.getByLabelText("Price per share"));
  await userEvent.type(screen.getByLabelText("Price per share"), "150");
}

beforeEach(() => {
  getQuote.mockReset();
  getQuote.mockResolvedValue(187.5);
});

describe("AddSecurityPanel validation", () => {
  it("rejects submit with a zero quantity", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.clear(screen.getByLabelText("Quantity"));
    await userEvent.type(screen.getByLabelText("Quantity"), "0");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Quantity must be greater than 0.")).toBeInTheDocument();
  });

  it("rejects submit with a negative price", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.clear(screen.getByLabelText("Price per share"));
    await userEvent.type(screen.getByLabelText("Price per share"), "-50");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Price per share must be greater than 0.")).toBeInTheDocument();
  });

  it("submits costBasis as quantity times price per share", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ ticker: "AAPL", quantity: 10, costBasis: 1500, category: "Stocks" }),
    );
  });

  it("rejects submit when the ticker doesn't resolve to a real quote", async () => {
    getQuote.mockResolvedValue(null);
    const { onSubmit } = renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "NOTREAL");
    await userEvent.tab();
    await screen.findByText("✕ Not found");
    await userEvent.type(screen.getByLabelText("Quantity"), "10");
    await userEvent.type(screen.getByLabelText("Price per share"), "150");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/Enter a valid ticker symbol/)).toBeInTheDocument();
  });

  it("rejects submit when the ticker was edited after being validated", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.type(screen.getByLabelText("Ticker"), "X");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/Enter a valid ticker symbol/)).toBeInTheDocument();
  });

  it("allows submit without a confirmed ticker when quote lookup is unauthorized", async () => {
    getQuote.mockRejectedValue({ isAxiosError: true, response: { status: 401 } });
    const { onSubmit } = renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.tab();
    await screen.findByText(/Log in to verify tickers/);
    await userEvent.type(screen.getByLabelText("Quantity"), "10");
    await userEvent.type(screen.getByLabelText("Price per share"), "150");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ ticker: "AAPL" }));
  });

  it("'Use current price' re-fetches and overwrites an already-typed price", async () => {
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.tab();
    await screen.findByText("✓ Valid");
    await userEvent.clear(screen.getByLabelText("Price per share"));
    await userEvent.type(screen.getByLabelText("Price per share"), "999");
    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));

    expect(await screen.findByDisplayValue("187.5")).toBeInTheDocument();
  });
});
