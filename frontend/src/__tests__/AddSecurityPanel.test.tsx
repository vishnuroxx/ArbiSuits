// Tests for AddSecurityPanel: input validation, category dedup, and quote-lookup error states.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getQuote } = vi.hoisted(() => ({ getQuote: vi.fn() }));
vi.mock("../api", () => ({ getQuote }));

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("../components/Toast", () => ({ toast }));

import AddSecurityPanel from "../components/Portfolio/AddSecurityPanel";

function renderPanel(existingCategories: string[] = []) {
  const onSubmit = vi.fn();
  const onClose = vi.fn();
  render(<AddSecurityPanel existingCategories={existingCategories} onSubmit={onSubmit} onClose={onClose} />);
  return { onSubmit, onClose };
}

// Assumes exactly one existing category, which the picker pre-selects on mount.
// Ticker validity is only checked on button click (Use current price / Add to portfolio), never on blur/type.
async function fillValidForm() {
  await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
  await userEvent.type(screen.getByLabelText("Quantity"), "10");
  await userEvent.type(screen.getByLabelText("Price per share"), "150");
}

beforeEach(() => {
  getQuote.mockReset();
  getQuote.mockResolvedValue(187.5);
  toast.mockReset();
});

describe("AddSecurityPanel validation", () => {
  it("does not check the ticker while typing or on blur", async () => {
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.tab();

    expect(getQuote).not.toHaveBeenCalled();
  });

  it("rejects submit with a zero quantity", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.clear(screen.getByLabelText("Quantity"));
    await userEvent.type(screen.getByLabelText("Quantity"), "0");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("Quantity must be greater than 0.")).toBeInTheDocument();
  });

  it("rejects submit with a negative price", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.clear(screen.getByLabelText("Price per share"));
    await userEvent.type(screen.getByLabelText("Price per share"), "-50");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("Price per share must be greater than 0.")).toBeInTheDocument();
  });

  it("submits costBasis as quantity times price per share", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ ticker: "AAPL", quantity: 10, costBasis: 1500, category: "Stocks" }),
    );
  });

  it("submits only once when 'Add to portfolio' is double-clicked", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    // A validated ticker makes handleSubmit synchronous, so two events fired before React
    // re-renders (and the parent would close the panel) both reach the same click handler.
    const button = screen.getByRole("button", { name: "Add to portfolio" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("blocks 'Add to portfolio' and toasts for a nonexistent ticker", async () => {
    getQuote.mockResolvedValue(null);
    const { onSubmit } = renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "NOTREAL");
    await userEvent.type(screen.getByLabelText("Quantity"), "10");
    await userEvent.type(screen.getByLabelText("Price per share"), "150");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith('"NOTREAL" is not a recognised ticker');
    expect(screen.queryByText(/is not a recognised ticker/)).not.toBeInTheDocument();
  });

  it("blocks and toasts for a malformed ticker without calling the API", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "SOMETHING WRONG");
    await userEvent.type(screen.getByLabelText("Quantity"), "10");
    await userEvent.type(screen.getByLabelText("Price per share"), "150");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(getQuote).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith('"SOMETHING WRONG" is not a recognised ticker');
  });

  it("shows a loading state on both buttons while the quote lookup is in flight", async () => {
    let resolveQuote: (price: number | null) => void;
    getQuote.mockReturnValue(new Promise((resolve) => (resolveQuote = resolve)));
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));

    const checkingButtons = await screen.findAllByRole("button", { name: "Checking…" });
    expect(checkingButtons).toHaveLength(2);
    checkingButtons.forEach((btn) => expect(btn).toBeDisabled());

    resolveQuote!(187.5);
    expect(await screen.findByRole("button", { name: "Use current price" })).toBeEnabled();
  });

  it("blocks 'Add to portfolio' and says the price could not be checked when the quote lookup errors", async () => {
    getQuote.mockRejectedValue(new Error("network error"));
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith('Couldn\'t check the price for "AAPL" right now. Please try again.');
  });

  it("does not call a failed lookup an unrecognised ticker", async () => {
    getQuote.mockRejectedValue(new Error("Request failed with status code 502"));
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));

    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
    expect(toast).not.toHaveBeenCalledWith(expect.stringContaining("not a recognised ticker"));
  });

  it("checks again on the next click after a failed lookup", async () => {
    getQuote.mockRejectedValueOnce(new Error("502")).mockResolvedValueOnce(150);
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));

    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));

    expect(getQuote).toHaveBeenCalledTimes(2);
    expect(await screen.findByDisplayValue("150")).toBeInTheDocument();
  });

  it("re-validates and blocks submit when the ticker was edited to something nonexistent since the last check", async () => {
    const { onSubmit } = renderPanel(["Stocks"]);
    await fillValidForm();
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    getQuote.mockResolvedValue(null);
    onSubmit.mockClear();
    await userEvent.type(screen.getByLabelText("Ticker"), "X");
    await userEvent.click(screen.getByRole("button", { name: "Add to portfolio" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith('"AAPLX" is not a recognised ticker');
  });

  it("blocks 'Use current price' and toasts for a nonexistent ticker, without touching the price field", async () => {
    getQuote.mockResolvedValue(null);
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "OSMEHTI");
    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));

    expect(await screen.findByLabelText("Price per share")).toHaveValue(null);
    expect(toast).toHaveBeenCalledWith('"OSMEHTI" is not a recognised ticker');
  });

  it("'Use current price' fetches and fills the price for a real ticker", async () => {
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));

    expect(await screen.findByDisplayValue("187.5")).toBeInTheDocument();
  });

  it("'Use current price' re-fetches and overwrites an already-typed price", async () => {
    renderPanel(["Stocks"]);
    await userEvent.type(screen.getByLabelText("Ticker"), "AAPL");
    await userEvent.type(screen.getByLabelText("Price per share"), "999");
    await userEvent.click(screen.getByRole("button", { name: "Use current price" }));

    expect(await screen.findByDisplayValue("187.5")).toBeInTheDocument();
  });
});
