// Tests for submitFeedback: posts the answer to the Google Form's formResponse endpoint.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { submitFeedback } from "../feedback";

const FORM = "https://docs.google.com/forms/d/e/FORM_ID";

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn().mockResolvedValue({});
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("VITE_FEEDBACK_FORM_URL", `${FORM}/formResponse`);
  vi.stubEnv("VITE_FEEDBACK_ENTRY_MESSAGE", "entry.222");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("submitFeedback", () => {
  it("posts the feedback under its entry id, without CORS", async () => {
    await submitFeedback("Love the DCF view");

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${FORM}/formResponse`);
    expect(init.method).toBe("POST");
    expect(init.mode).toBe("no-cors");
    expect(init.body).toBeInstanceOf(URLSearchParams);
    expect([...init.body.entries()]).toEqual([["entry.222", "Love the DCF view"]]);
  });

  it("turns a pasted viewform link into the formResponse endpoint", async () => {
    vi.stubEnv("VITE_FEEDBACK_FORM_URL", `${FORM}/viewform?usp=sf_link`);
    await submitFeedback("hi");
    expect(fetchMock.mock.calls[0][0]).toBe(`${FORM}/formResponse`);
  });

  it("refuses to send when the form is not configured", async () => {
    vi.stubEnv("VITE_FEEDBACK_FORM_URL", "");
    await expect(submitFeedback("hi")).rejects.toThrow(/not configured/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("propagates a network failure", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(submitFeedback("hi")).rejects.toThrow("Failed to fetch");
  });
});
