// Tests for the scroll math behind the hero-to-analysis handoff.
import { describe, expect, it } from "vitest";

import { computeLandingScroll } from "../utils/landingScroll";

const HERO_HEIGHT = 800;
const NAV_HEIGHT = 64;

describe("computeLandingScroll", () => {
  it("reports no progress and an active hero at the top of the page", () => {
    const scroll = computeLandingScroll(0, HERO_HEIGHT, NAV_HEIGHT);

    expect(scroll.progress).toBe(0);
    expect(scroll.isHeroActive).toBe(true);
  });

  it("reports half progress after half of the hero travel", () => {
    const halfTravel = (HERO_HEIGHT - NAV_HEIGHT) / 2;

    const scroll = computeLandingScroll(halfTravel, HERO_HEIGHT, NAV_HEIGHT);

    expect(scroll.progress).toBe(0.5);
  });

  it("reports full progress once the sheet reaches the nav bar", () => {
    const scroll = computeLandingScroll(HERO_HEIGHT - NAV_HEIGHT, HERO_HEIGHT, NAV_HEIGHT);

    expect(scroll.progress).toBe(1);
  });

  it("caps progress at one when scrolled far past the hero", () => {
    const scroll = computeLandingScroll(5000, HERO_HEIGHT, NAV_HEIGHT);

    expect(scroll.progress).toBe(1);
  });

  it("keeps progress at zero when the page is pulled down past the top", () => {
    const scroll = computeLandingScroll(-40, HERO_HEIGHT, NAV_HEIGHT);

    expect(scroll.progress).toBe(0);
    expect(scroll.isHeroActive).toBe(true);
  });

  it("hands the nav bar over to the sheet just before the sheet reaches it", () => {
    const handoff = HERO_HEIGHT - NAV_HEIGHT * 1.5;

    const before = computeLandingScroll(handoff - 1, HERO_HEIGHT, NAV_HEIGHT);
    const after = computeLandingScroll(handoff, HERO_HEIGHT, NAV_HEIGHT);

    expect(before.isHeroActive).toBe(true);
    expect(after.isHeroActive).toBe(false);
  });

  it("treats the Begin destination as fully handed over", () => {
    const scroll = computeLandingScroll(HERO_HEIGHT - NAV_HEIGHT, HERO_HEIGHT, NAV_HEIGHT);

    expect(scroll.isHeroActive).toBe(false);
  });

  it("stays finite when the hero has no measured height", () => {
    const scroll = computeLandingScroll(0, 0, 0);

    expect(scroll.progress).toBe(0);
  });
});
