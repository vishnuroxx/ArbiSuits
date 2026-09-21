/**
 * How many nav heights above the sheet the nav stops sitting over the hero.
 *
 * The nav turns solid slightly before the sheet reaches it, so a solid bar never overlaps hero
 * artwork and a transparent bar is never left over the cream sheet.
 */
const NAV_HANDOFF_MULTIPLE = 1.5;

/** Where the visitor is in the scroll from the hero to the analysis sheet. */
export interface LandingScroll {
  /** How far the sheet has covered the hero, from 0 (untouched) to 1 (arrived under the nav). */
  readonly progress: number;
  /** Whether the hero is still the section behind the nav bar. */
  readonly isHeroActive: boolean;
}

/**
 * Returns how far the analysis sheet has slid over the pinned hero.
 *
 * @param scrollY - Vertical scroll offset of the page, in pixels.
 * @param heroHeight - Height of the pinned hero, in pixels.
 * @param navHeight - Height of the sticky nav bar, in pixels.
 * @returns The cover progress and whether the hero still sits behind the nav.
 */
export function computeLandingScroll(
  scrollY: number,
  heroHeight: number,
  navHeight: number,
): LandingScroll {
  const travel = Math.max(heroHeight - navHeight, 1);
  return {
    progress: Math.min(Math.max(scrollY / travel, 0), 1),
    isHeroActive: scrollY < heroHeight - navHeight * NAV_HANDOFF_MULTIPLE,
  };
}
