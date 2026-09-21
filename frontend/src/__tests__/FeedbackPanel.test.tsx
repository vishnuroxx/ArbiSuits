// Tests for the FeedbackPanel: single feedback field, submit gating, success and failure paths.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { submitFeedback } = vi.hoisted(() => ({ submitFeedback: vi.fn() }));
vi.mock("../feedback", () => ({ submitFeedback }));

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock("../components/Toast", () => ({ toast }));

import FeedbackPanel from "../components/Panels/FeedbackPanel";

function renderPanel() {
  const setFeedbackOpen = vi.fn();
  render(<FeedbackPanel setFeedbackOpen={setFeedbackOpen} />);
  return { setFeedbackOpen };
}

beforeEach(() => {
  submitFeedback.mockReset();
  toast.mockReset();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

describe("FeedbackPanel", () => {
  it("keeps Send disabled until there is non-blank feedback", async () => {
    renderPanel();
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Feedback"), "   ");
    expect(send).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Feedback"), "Nice");
    expect(send).toBeEnabled();
  });

  it("sends the trimmed feedback, thanks the user, and closes", async () => {
    submitFeedback.mockResolvedValue(undefined);
    const { setFeedbackOpen } = renderPanel();

    await userEvent.type(screen.getByLabelText("Feedback"), " Love the DCF view ");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(submitFeedback).toHaveBeenCalledWith("Love the DCF view");
    expect(toast).toHaveBeenCalledWith("Thanks for your feedback!", "success");
    expect(setFeedbackOpen).toHaveBeenCalledWith(false);
  });

  it("stays open with an error and keeps the text when sending fails", async () => {
    submitFeedback.mockRejectedValue(new TypeError("Failed to fetch"));
    const { setFeedbackOpen } = renderPanel();

    await userEvent.type(screen.getByLabelText("Feedback"), "Nice");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't send/i);
    expect(setFeedbackOpen).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Feedback")).toHaveValue("Nice");
  });

  it("closes from the close button", async () => {
    const { setFeedbackOpen } = renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(setFeedbackOpen).toHaveBeenCalledWith(false);
  });
});
