// Tests for the landing page: the intro copy, the Begin button, and the nav hand-off marker.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import LandingPage from "../components/Landing/LandingPage";

vi.mock("../components/Portfolio/PortfolioManager", () => ({
  default: () => <div>portfolio analysis</div>,
}));

const scrollIntoView = vi.fn();

function stubReducedMotion(prefersReduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: prefersReduced })),
  );
}

describe("LandingPage", () => {
  beforeEach(() => {
    scrollIntoView.mockClear();
    window.HTMLElement.prototype.scrollIntoView = scrollIntoView;
    stubReducedMotion(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the name, the tagline, and the pitch", () => {
    render(<LandingPage />);

    expect(screen.getByText("ArbiSuits")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Make decisions peacefully." }),
    ).toBeInTheDocument();
    expect(screen.getByText("A tool to help you invest wisely.")).toBeInTheDocument();
  });

  it("renders the portfolio analysis below the intro", () => {
    render(<LandingPage />);

    const analysis = screen.getByRole("region", { name: "Portfolio analysis" });

    expect(analysis).toHaveTextContent("portfolio analysis");
  });

  it("scrolls smoothly to the analysis when Begin is pressed", async () => {
    render(<LandingPage />);

    await userEvent.click(screen.getByRole("button", { name: "Begin" }));

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
    expect(scrollIntoView.mock.contexts[0]).toBe(
      screen.getByRole("region", { name: "Portfolio analysis" }),
    );
  });

  it("jumps instead of gliding when the visitor prefers reduced motion", async () => {
    stubReducedMotion(true);
    render(<LandingPage />);

    await userEvent.click(screen.getByRole("button", { name: "Begin" }));

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "instant", block: "start" });
  });

  it("clears the transparent-nav marker when the landing page is left", () => {
    const { unmount } = render(<LandingPage />);
    expect(document.documentElement.dataset.landingHero).toBe("active");

    unmount();

    expect(document.documentElement.dataset.landingHero).toBeUndefined();
  });
});
