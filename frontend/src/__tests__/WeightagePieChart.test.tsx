// Tests for the weightage card: sliders preview a new split, and Apply rebalances the holdings to it.
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { savePortfolio } = vi.hoisted(() => ({ savePortfolio: vi.fn() }));
vi.mock("../portfolio/persistence", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../portfolio/persistence")>()),
  savePortfolio,
}));

import WeightagePieChart from "../components/Portfolio/WeightagePieChart";
import { Security, totalValue } from "../portfolio/domain";
import { usePortfolioStore } from "../portfolio/store";
import { formatCurrency } from "../utils/format";

function security(id: string, category: string, quantity: number, entryPrice: number, livePrice: number) {
  return new Security({ id, ticker: id.toUpperCase(), quantity, costBasis: quantity * entryPrice, category, livePrice });
}

/** Stock 60% ($6,000) and Bond 40% ($4,000). */
const twoCategories = () => [
  security("aapl", "Stock", 30, 90, 100),
  security("msft", "Stock", 15, 180, 200),
  security("bnd", "Bond", 40, 95, 100),
];

/** Stock 50%, Bond 30%, Cash 20% of $10,000. */
const threeCategories = () => [
  security("aapl", "Stock", 50, 90, 100),
  security("bnd", "Bond", 30, 95, 100),
  security("cash", "Cash", 20, 100, 100),
];

const setPortfolio = (securities: Security[]) => act(() => usePortfolioStore.setState({ securities }));
const held = (id: string) => usePortfolioStore.getState().securities.find((s) => s.id === id)!;
const slider = (category: string) => screen.getByLabelText(`${category} share`) as HTMLInputElement;
const drag = (category: string, percent: number) => fireEvent.change(slider(category), { target: { value: String(percent) } });
const arcLength = (container: HTMLElement, index: number) =>
  Number.parseFloat(container.querySelectorAll("svg circle")[index + 1].getAttribute("stroke-dasharray")!.split(" ")[0]);
const CIRCUMFERENCE = 2 * Math.PI * 52;

beforeEach(() => {
  act(() => usePortfolioStore.setState({ securities: twoCategories(), startDate: null }));
  savePortfolio.mockReset();
});

describe("WeightagePieChart", () => {
  it("shows a slider and a percentage for each category, with the caption and the note", () => {
    render(<WeightagePieChart />);

    expect(screen.getByText("Drag to rebalance")).toBeInTheDocument();
    expect(screen.getByText("Adjusting a slider rebalances the others proportionally.")).toBeInTheDocument();
    expect(slider("Stock").value).toBe("60");
    expect(slider("Bond").value).toBe("40");
    expect(screen.getByText("60%")).toBeInTheDocument();
    expect(screen.getByText("40%")).toBeInTheDocument();
  });

  it("shows the total value in the middle of the donut", () => {
    render(<WeightagePieChart />);
    expect(screen.getByText(formatCurrency(10000))).toBeInTheDocument();
  });

  it("does not offer Apply or Reset until a slider has moved", () => {
    render(<WeightagePieChart />);

    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();
  });
});

describe("WeightagePieChart previewing a drag", () => {
  it("moves the other category the opposite way, and updates the percentages and the donut", () => {
    const { container } = render(<WeightagePieChart />);
    drag("Stock", 70);

    expect(screen.getByText("70%")).toBeInTheDocument();
    expect(screen.getByText("30%")).toBeInTheDocument();
    expect(slider("Bond").value).toBe("30");
    expect(arcLength(container, 0)).toBeCloseTo(0.7 * CIRCUMFERENCE, 1);
    expect(arcLength(container, 1)).toBeCloseTo(0.3 * CIRCUMFERENCE, 1);
  });

  it("changes no quantities and saves nothing until Apply", () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);

    expect(held("aapl").quantity).toBe(30);
    expect(held("bnd").quantity).toBe(40);
    expect(savePortfolio).not.toHaveBeenCalled();
  });

  it("keeps the total the same while previewing", () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);

    expect(screen.getByText(formatCurrency(10000))).toBeInTheDocument();
  });

  it("scales the other categories in proportion when there are three", () => {
    setPortfolio(threeCategories());
    render(<WeightagePieChart />);
    drag("Stock", 60);

    expect(slider("Stock").value).toBe("60");
    expect(slider("Bond").value).toBe("24");
    expect(slider("Cash").value).toBe("16");
  });

  it("stops a slider at 1% and 99%, so no category can be wiped out", () => {
    render(<WeightagePieChart />);

    expect(slider("Stock").min).toBe("1");
    expect(slider("Stock").max).toBe("99");
    drag("Stock", 100);
    expect(slider("Bond").value).toBe("1");
  });

  it("offers Apply and Reset after a slider moves", () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);

    expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();
    expect(screen.getByText(/Entry prices stay the same/)).toBeInTheDocument();
  });

  it("takes Apply away again when the slider is put back where it started", () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);
    drag("Stock", 60);

    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
  });

  it("is a native range input with a 1% step and a spoken value, which is what makes the arrow keys work", () => {
    render(<WeightagePieChart />);

    expect(slider("Stock")).toHaveAttribute("type", "range");
    expect(slider("Stock")).toHaveAttribute("step", "1");
    expect(slider("Stock")).toHaveAttribute("aria-valuetext", "60%");
    expect(slider("Stock")).not.toHaveAttribute("tabindex", "-1");
  });
});

describe("WeightagePieChart applying a rebalance", () => {
  it("raises every Stock quantity by one factor and lowers every Bond quantity", async () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(held("aapl").quantity).toBeCloseTo(35, 3);
    expect(held("msft").quantity).toBeCloseTo(17.5, 3);
    expect(held("bnd").quantity).toBeCloseTo(30, 3);
  });

  it("keeps every entry price and the portfolio's total value", async () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    const entry = (id: string) => held(id).costBasis / held(id).quantity;
    expect(entry("aapl")).toBeCloseTo(90, 8);
    expect(entry("msft")).toBeCloseTo(180, 8);
    expect(entry("bnd")).toBeCloseTo(95, 8);
    expect(totalValue(usePortfolioStore.getState().securities)).toBeCloseTo(10000, 1);
  });

  it("saves the new quantities", async () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(savePortfolio).toHaveBeenCalledTimes(1);
  });

  it("settles on the new split, and clears the preview buttons", async () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(slider("Stock").value).toBe("70");
    expect(slider("Bond").value).toBe("30");
    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
  });

  it("can be done again from the new split", async () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    drag("Stock", 55);
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    expect(slider("Stock").value).toBe("55");
    expect(held("aapl").quantity).toBeCloseTo(30 * (55 / 60), 2);
  });
});

describe("WeightagePieChart resetting and stale previews", () => {
  it("drops the preview on Reset, leaving the holdings alone", async () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(slider("Stock").value).toBe("60");
    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
    expect(held("aapl").quantity).toBe(30);
    expect(savePortfolio).not.toHaveBeenCalled();
  });

  it("drops the preview if the holdings change underneath it, so it is never applied to a different portfolio", () => {
    render(<WeightagePieChart />);
    drag("Stock", 70);

    setPortfolio([...twoCategories(), security("gld", "Bond", 10, 100, 100)]);

    expect(screen.queryByRole("button", { name: "Apply" })).not.toBeInTheDocument();
    expect(slider("Stock").value).not.toBe("70");
  });
});

describe("WeightagePieChart with too few categories", () => {
  it("disables the slider and explains why when there is only one category", () => {
    setPortfolio([security("aapl", "Stock", 10, 90, 100)]);
    render(<WeightagePieChart />);

    expect(slider("Stock")).toBeDisabled();
    expect(screen.getByText("Add another category to rebalance")).toBeInTheDocument();
    expect(screen.queryByText("Adjusting a slider rebalances the others proportionally.")).not.toBeInTheDocument();
  });

  it("shows an empty donut with no sliders when there are no holdings", () => {
    setPortfolio([]);
    render(<WeightagePieChart />);

    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByText("Drag to rebalance")).not.toBeInTheDocument();
    expect(screen.getByText("Total")).toBeInTheDocument();
  });
});
