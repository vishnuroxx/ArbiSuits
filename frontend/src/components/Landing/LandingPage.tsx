import { useRef } from "react";

import PortfolioManager from "../Portfolio/PortfolioManager";
import LandingHero from "./LandingHero";
import { useLandingScroll } from "./useLandingScroll";
import "./Landing.css";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Returns whether the visitor has asked the system to minimize motion. */
function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Renders the landing page: a pinned intro that the portfolio analysis slides up over on scroll.
 */
export default function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const sheetEdgeRef = useRef<HTMLDivElement>(null);
  const analysisRef = useRef<HTMLElement>(null);
  const isHeroActive = useLandingScroll(heroRef, sheetEdgeRef);

  function scrollToAnalysis() {
    // "instant" because the page-wide smooth scroll would otherwise ignore reduced motion.
    analysisRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? "instant" : "smooth",
      block: "start",
    });
  }

  return (
    <div className="landing">
      <LandingHero ref={heroRef} isActive={isHeroActive} onBegin={scrollToAnalysis} />
      <section ref={analysisRef} className="landing-sheet" aria-label="Portfolio analysis">
        <div ref={sheetEdgeRef} className="landing-sheet-edge" aria-hidden="true" />
        <div className="landing-sheet-content">
          <PortfolioManager />
        </div>
      </section>
    </div>
  );
}
