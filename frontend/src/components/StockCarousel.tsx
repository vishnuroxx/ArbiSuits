import { useEffect, useState } from "react";
import { getScreenerData } from "../api";
import { useDragScroll } from "../utils/useDragScroll";

export default function StockCarousel({ onSelect }: any) {
  const { ref, drag, handlers } = useDragScroll<HTMLDivElement>();
  const [tickers, setTickers] = useState<string[]>([]);

  useEffect(() => {
    getScreenerData()
      .then((rows) => setTickers(rows.map((r) => r.ticker_id)))
      .catch(console.error);
  }, []);

  // repeat enough to overflow the track, then duplicate for a seamless loop
  const repeats = tickers.length ? Math.max(1, Math.ceil(20 / tickers.length)) : 0;
  const half = Array.from({ length: repeats }, () => tickers).flat();
  const loop = [...half, ...half];

  // auto-scroll, paused while hovering or dragging
  useEffect(() => {
    const el = ref.current;
    if (!el || !loop.length) return;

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
  }, [tickers.length]);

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
