import { useEffect, useRef, useState } from "react";
import BasicMetrics from "./BasicMetrics";
import CurrentPortfolio from "./CurrentPortfolio";
import StockGraphReturns from "./StockGraphReturns";
import WeightagePieChart from "./WeightagePieChart";

export default function PortfolioManager() {
  const rightColumnRef = useRef<HTMLDivElement>(null);
  const [rightColumnHeight, setRightColumnHeight] = useState<number | null>(null);

  useEffect(() => {
    const el = rightColumnRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setRightColumnHeight(entry.contentRect.height));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="portfolio-manager">
      <StockGraphReturns />
      <div className="portfolio-columns">
        <CurrentPortfolio maxHeight={rightColumnHeight} />
        <div className="portfolio-column-right" ref={rightColumnRef}>
          <WeightagePieChart />
          <BasicMetrics />
        </div>
      </div>
    </div>
  );
}
