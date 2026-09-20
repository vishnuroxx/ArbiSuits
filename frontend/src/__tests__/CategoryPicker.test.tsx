// Tests for CategoryPicker: case-insensitive category reuse and outside-click dismissal.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CategoryPicker from "../components/Portfolio/CategoryPicker";

describe("CategoryPicker", () => {
  it("reuses an existing category's casing instead of creating a near-duplicate", async () => {
    const onChange = vi.fn();
    render(<CategoryPicker categories={["Stocks"]} value="" onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: /Select category/ }));
    await userEvent.type(screen.getByPlaceholderText("New category…"), "stocks");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(onChange).toHaveBeenCalledWith("Stocks");
  });

  it("creates a new category when no case-insensitive match exists", async () => {
    const onChange = vi.fn();
    render(<CategoryPicker categories={["Stocks"]} value="" onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: /Select category/ }));
    await userEvent.type(screen.getByPlaceholderText("New category…"), "Bonds");
    await userEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(onChange).toHaveBeenCalledWith("Bonds");
  });

  it("closes the menu when clicking outside", async () => {
    render(
      <div>
        <CategoryPicker categories={["Stocks"]} value="" onChange={vi.fn()} />
        <button>outside</button>
      </div>,
    );

    await userEvent.click(screen.getByRole("button", { name: /Select category/ }));
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await userEvent.click(screen.getByText("outside"));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
