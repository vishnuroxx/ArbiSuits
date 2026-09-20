// Tests for a security card: the price on the start date, and the profit or loss colored green or red.
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SecurityCardView from "../components/Portfolio/SecurityCardView";
import { Security } from "../portfolio/domain";
import type { SecurityView } from "../portfolio/pricing";
import { formatCurrency } from "../utils/format";

const security = new Security({ id: "1", ticker: "AAPL", quantity: 10, costBasis: 1000, category: "Tech", livePrice: 150 });

function renderCard(view: SecurityView) {
  return render(<SecurityCardView security={security} view={view} onDelete={vi.fn()} onRefreshPrice={vi.fn()} />);
}

const view = (overrides: Partial<SecurityView> = {}): SecurityView => ({
  entryPrice: 100,
  entryDate: "2024-03-18",
  gainLoss: { amount: 500, percent: 0.5 },
  note: null,
  ...overrides,
});

describe("SecurityCardView profit and loss", () => {
  it("shows a gain in green, with a plus sign, as an amount and a percent", () => {
    renderCard(view({ gainLoss: { amount: 500, percent: 0.5 } }));

    const gain = screen.getByText("+$500 (+50.0%)");
    expect(gain).toHaveClass("positive");
    expect(gain).not.toHaveClass("negative");
  });

  it("shows a loss in red, with a minus sign, as an amount and a percent", () => {
    renderCard(view({ gainLoss: { amount: -250, percent: -0.2 } }));

    const loss = screen.getByText("-$250 (-20.0%)");
    expect(loss).toHaveClass("negative");
    expect(loss).not.toHaveClass("positive");
  });

  it("shows no movement in the muted color, neither green nor red", () => {
    renderCard(view({ gainLoss: { amount: 0, percent: 0 } }));

    const flat = screen.getByText("$0 (0.0%)");
    expect(flat).toHaveClass("muted");
    expect(flat).not.toHaveClass("positive");
    expect(flat).not.toHaveClass("negative");
  });

  it("colors the amount and the percent together, as one value", () => {
    renderCard(view({ gainLoss: { amount: -250, percent: -0.2 } }));

    expect(screen.getByText(/-\$250/)).toBe(screen.getByText(/-20\.0%/));
  });

  it("shows a dash in the muted color, explained on hover, when there is no profit or loss to show", () => {
    renderCard(view({ entryPrice: null, entryDate: null, gainLoss: null, note: "No price data for this ticker." }));

    const dashes = screen.getAllByTitle("No price data for this ticker.");
    expect(dashes).toHaveLength(2);
    expect(dashes.map((d) => d.textContent)).toEqual(["—", "—"]);
    expect(dashes[1]).toHaveClass("muted");
  });
});

describe("SecurityCardView entry price", () => {
  it("shows the price on the start date, and which trading day it is from on hover", () => {
    renderCard(view({ entryPrice: 173.72, entryDate: "2024-03-18" }));

    expect(screen.getByText(formatCurrency(173.72))).toHaveAttribute("title", "Close on 2024-03-18");
  });

  it("still shows the quantity and the current value", () => {
    renderCard(view());

    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(security.marketValue()))).toBeInTheDocument();
  });
});
