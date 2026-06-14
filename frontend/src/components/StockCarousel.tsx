import { useEffect } from "react";
import { STOCKS } from "../mock_data";
import { useDragScroll } from "../utils/useDragScroll";

export default function StockCarousel({ onSelect }: any) {
  const { ref, drag, handlers } = useDragScroll<HTMLDivElement>();

  // repeat enough to overflow the track, then duplicate for a seamless loop
  const tickers = Object.keys(STOCKS);
  const half = Array.from({ length: 6 }, () => tickers).flat();
  const loop = [...half, ...half];

  // auto-scroll, paused while hovering or dragging
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let raf = 0;
    let paused = false;
    el.scrollLeft = el.scrollWidth / 2;

    const step = () => {
      if (!paused && !drag.current.active) {
        el.scrollLeft -= 0.5;
        if (el.scrollLeft <= 0) el.scrollLeft += el.scrollWidth / 2;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    const pause = () => (paused = true);
    const resume = () => (paused = false);
    el.addEventListener("mouseenter", pause);
    el.addEventListener("mouseleave", resume);

    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("mouseenter", pause);
      el.removeEventListener("mouseleave", resume);
    };
  }, []);

  return (
    <section className="stock-carousel">
      <div className="carousel-track" ref={ref} {...handlers}>
        {loop.map((t, i) => (
          <div
            className="carousel-item"
            key={i}
            onClick={() => !drag.current.moved && onSelect(t)}
          >
            {t}
          </div>
        ))}
      </div>
    </section>
  );
}
