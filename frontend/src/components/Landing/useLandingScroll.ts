import { useEffect, useState } from "react";
import type { RefObject } from "react";

import { computeLandingScroll } from "../../utils/landingScroll";

const PROGRESS_PROPERTY = "--landing-progress";

function readNavHeight(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--nav-h");
  return Number.parseFloat(raw) || 0;
}

/**
 * Drives the scroll handoff from the pinned hero to the analysis sheet.
 *
 * Writes the cover progress as a CSS variable on only the two elements that animate with it, so
 * scrolling never restyles the analysis page. While the hero is behind the nav bar, also marks the
 * document so the nav can go transparent over the artwork.
 *
 * @param heroRef - The pinned hero section.
 * @param sheetEdgeRef - The background layer of the analysis sheet.
 * @returns Whether the hero is still the section behind the nav bar.
 */
export function useLandingScroll(
  heroRef: RefObject<HTMLElement | null>,
  sheetEdgeRef: RefObject<HTMLElement | null>,
): boolean {
  const [isHeroActive, setHeroActive] = useState(true);

  useEffect(() => {
    let frame = 0;

    function applyScroll() {
      frame = 0;
      const hero = heroRef.current;
      if (!hero) {
        return;
      }
      const scroll = computeLandingScroll(window.scrollY, hero.offsetHeight, readNavHeight());
      hero.style.setProperty(PROGRESS_PROPERTY, String(scroll.progress));
      sheetEdgeRef.current?.style.setProperty(PROGRESS_PROPERTY, String(scroll.progress));
      setHeroActive(scroll.isHeroActive);
    }

    function scheduleScroll() {
      if (!frame) {
        frame = requestAnimationFrame(applyScroll);
      }
    }

    scheduleScroll();
    window.addEventListener("scroll", scheduleScroll, { passive: true });
    window.addEventListener("resize", scheduleScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleScroll);
      window.removeEventListener("resize", scheduleScroll);
    };
  }, [heroRef, sheetEdgeRef]);

  useEffect(() => {
    const root = document.documentElement;
    if (isHeroActive) {
      root.dataset.landingHero = "active";
    } else {
      delete root.dataset.landingHero;
    }
    return () => {
      delete root.dataset.landingHero;
    };
  }, [isHeroActive]);

  return isHeroActive;
}
