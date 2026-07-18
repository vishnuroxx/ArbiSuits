// Tests for the SettingsPanel: the reset button restores the default valuation settings.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import SettingsPanel from "../components/SettingsPanel";
import { DEFAULT_SETTINGS } from "../api";

function renderPanel(overrides = {}) {
  const props = {
    data: null,
    settings: { ...DEFAULT_SETTINGS, taxRate: 0.5 },
    setSettings: vi.fn(),
    setSettingsOpen: vi.fn(),
    handleAnalysis: vi.fn(),
    toSpin: false,
    ...overrides,
  };
  render(<SettingsPanel {...props} />);
  return props;
}

describe("SettingsPanel", () => {
  it("renders a slider per valuation setting", () => {
    renderPanel();
    expect(screen.getAllByRole("slider")).toHaveLength(7);
  });

  it("resets the settings to defaults", async () => {
    const { setSettings } = renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    expect(setSettings).toHaveBeenCalledWith(DEFAULT_SETTINGS);
  });
});
