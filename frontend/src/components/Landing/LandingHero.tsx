import type { RefObject } from "react";

import heroLarge from "../../assets/landing_background_2560.jpg";
import heroSmall from "../../assets/landing_background_1280.jpg";

interface LandingHeroProps {
  /** The pinned section, read by the scroll handoff. */
  ref: RefObject<HTMLElement | null>;
  /** Whether the hero is still behind the nav; a covered hero must not take keyboard focus. */
  isActive: boolean;
  /** Called when the visitor chooses to begin. */
  onBegin: () => void;
}

/**
 * Renders the full-screen intro: the painting, the tagline, and the Begin button.
 *
 * @param props - The pinned-section ref, whether the hero is active, and the Begin handler.
 */
export default function LandingHero({ ref, isActive, onBegin }: LandingHeroProps) {
  return (
    <section ref={ref} className="landing-hero" aria-label="ArbiSuits introduction">
      <img
        className="landing-hero-image"
        src={heroLarge}
        srcSet={`${heroSmall} 1280w, ${heroLarge} 2560w`}
        sizes="100vw"
        alt=""
        decoding="async"
        fetchPriority="high"
      />
      <div className="landing-hero-scrim" aria-hidden="true" />
      <div className="landing-hero-content" inert={!isActive}>
        <p className="landing-hero-brand">ArbiSuits</p>
        <h1 className="landing-hero-headline">Make decisions peacefully.</h1>
        <p className="landing-hero-subline">A tool to help you invest wisely.</p>
        <button type="button" className="landing-begin" onClick={onBegin}>
          Begin
          <span className="landing-begin-arrow" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 5v14" />
              <path d="m6 13 6 6 6-6" />
            </svg>
          </span>
        </button>
      </div>
    </section>
  );
}
