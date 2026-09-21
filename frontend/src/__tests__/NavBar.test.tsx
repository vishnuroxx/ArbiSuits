// Tests for the NavBar ticker search: shown only on the analysis view, submits via setTicker.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import NavBar from "../components/NavBar";

function renderNavBar(overrides = {}) {
  const props = {
    goHome: vi.fn(),
    ticker: "",
    setTicker: vi.fn(),
    showSearch: false,
    toSpin: false,
    setSettingsOpen: vi.fn(),
    setIsNewsOpen: vi.fn(),
    setScreener: vi.fn(),
    user: null,
    onLoginClick: vi.fn(),
    onLogout: vi.fn(),
    onFeedbackClick: vi.fn(),
    ...overrides,
  };
  render(<NavBar {...props} />);
  return props;
}

describe("NavBar search", () => {
  it("hides the search unless a stock is being viewed", () => {
    renderNavBar();
    expect(screen.queryByPlaceholderText("Analyse ticker...")).toBeNull();
  });

  it("submits a typed ticker uppercased and clears the input", async () => {
    const { setTicker } = renderNavBar({ showSearch: true, ticker: "TSLA" });
    const input = screen.getByPlaceholderText("Analyse ticker...");
    await userEvent.type(input, "aapl{Enter}");
    expect(setTicker).toHaveBeenCalledWith("AAPL");
    expect(input).toHaveValue("");
  });

  it("does nothing when the displayed ticker is re-submitted", async () => {
    const { setTicker } = renderNavBar({ showSearch: true, ticker: "TSLA" });
    await userEvent.type(screen.getByPlaceholderText("Analyse ticker..."), "TSLA{Enter}");
    expect(setTicker).not.toHaveBeenCalled();
  });

  it("locks the input while an analysis is in flight", () => {
    renderNavBar({ showSearch: true, toSpin: true });
    expect(screen.getByPlaceholderText("Analyse ticker...")).toBeDisabled();
  });
});

describe("NavBar feedback button", () => {
  it.each([
    ["landing page", { showSearch: false }],
    ["stock analysis view", { showSearch: true }],
  ])("opens the feedback form from the %s", async (_view, overrides) => {
    const { onFeedbackClick } = renderNavBar(overrides);
    await userEvent.click(screen.getByRole("button", { name: "Feedback" }));
    expect(onFeedbackClick).toHaveBeenCalledTimes(1);
  });
});
