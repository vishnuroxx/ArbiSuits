import BasicMetrics from "./BasicMetrics";
import CurrentPortfolio from "./CurrentPortfolio";
import StockGraphReturns from "./StockGraphReturns";
import WeightagePieChart from "./WeightagePieChart";

export default function PortfolioManager() {
  return (
    <div className="portfolio-manager">
      <StockGraphReturns />
      <div className="portfolio-columns">
        <CurrentPortfolio />
        <div className="portfolio-column-right">
          <WeightagePieChart />
          <BasicMetrics />
        </div>
      </div>
    </div>
  );
}
