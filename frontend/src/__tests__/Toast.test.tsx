// Tests for the toast system: fire from anywhere via toast(), auto-expire, click to dismiss.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Toast, { toast } from "../components/Toast";

afterEach(() => vi.useRealTimers());

describe("Toast", () => {
  it("shows a fired toast with its kind and expires it", () => {
    vi.useFakeTimers();
    render(<Toast />);
    act(() => toast("Something broke"));
    expect(screen.getByText("Something broke")).toHaveClass("toast-error");

    act(() => vi.advanceTimersByTime(4100));
    expect(screen.queryByText("Something broke")).toBeNull();
  });

  it("dismisses a toast when clicked", () => {
    render(<Toast />);
    act(() => toast("Saved", "success"));
    fireEvent.click(screen.getByText("Saved"));
    expect(screen.queryByText("Saved")).toBeNull();
  });

  it("stacks multiple toasts at once", () => {
    render(<Toast />);
    act(() => {
      toast("one");
      toast("two", "info");
    });
    expect(screen.getByText("one")).toBeInTheDocument();
    expect(screen.getByText("two")).toHaveClass("toast-info");
  });
});
