// Unit tests for the password-strength meter that gates registration (score must reach 3).
import { describe, expect, it } from "vitest";
import { passwordStrength } from "../passwordStrength";

describe("passwordStrength", () => {
  it("scores an empty password as 0 with no label", () => {
    expect(passwordStrength("")).toEqual({ score: 0, label: "", hint: "" });
  });

  it("rejects passwords shorter than 8 characters", () => {
    const s = passwordStrength("short");
    expect(s.score).toBe(0);
    expect(s.hint).toMatch(/8 characters/);
  });

  it("rejects a common password outright", () => {
    const s = passwordStrength("password");
    expect(s.score).toBe(0);
    expect(s.hint).toMatch(/too common/);
  });

  it("scores a short, low-variety password below the gate", () => {
    // 9 chars, only lower + digit -> not strong enough to register.
    expect(passwordStrength("abcdefgh1").score).toBeLessThan(3);
  });

  it("passes a long passphrase at or above the gate", () => {
    // The password the auth tests use — must clear the score>=3 gate.
    const s = passwordStrength("correct-horse-battery-staple");
    expect(s.score).toBeGreaterThanOrEqual(3);
    expect(s.hint).toBe("");
  });

  it("scores a long, mixed-class password as Strong", () => {
    const s = passwordStrength("Tr0ub4dour&Longer99");
    expect(s.score).toBe(4);
    expect(s.label).toBe("Strong");
  });
});
