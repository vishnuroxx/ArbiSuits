import BooleanMetric from "./metricsCards/BooleanMetric";
import KeyMetrics from "./metricsCards/KeyMetric";
import Metric from "./metricsCards/Metric";
import NewsCard from "./news/NewsCard";
import StockInformationPanel from "./Panels/StockInformationPanel";
import StockCarousel from "./StockCarousel";
import { useDragScroll } from "../utils/useDragScroll";
import { metricsDataMap } from "./record_mappings/mappings";

export default function StockDataCard({ data, news, onSelect }: any) {
  const { ref, drag, handlers } = useDragScroll<HTMLDivElement>();
  return (
    <div className="data-cards">
      <StockCarousel onSelect={onSelect} />

      <div className="dashboard-content">
        <StockInformationPanel data={data["qualitativeMetrics"] ?? {}} />

        <section className="booleanMetrics">
          <h2>Quality Checks</h2>
          <div>
            {Object.entries(data["booleanMetrics"] ?? {}).map(
              ([key, value]: any) => {
                const config = metricsDataMap[key];
                if (config && config.type == "boolean") {
                  return (
                    <BooleanMetric
                      label={config.name}
                      value={[value, data["booleanMetrics"][config.value_key]]}
                    />
                  );
                }
              },
            )}
          </div>
        </section>

        <div className="bottom-row">
          <section className="metrics">
            <h2>Metrics</h2>
            <div>
              {Object.entries(data["overallMetrics"] ?? {}).map(
                ([key, value]: any) => {
                  const config = metricsDataMap[key];
                  if (config) {
                    return <Metric label={config.name} value={value} />;
                  }
                  return <Metric label={key} value={value} />;
                },
              )}
            </div>
          </section>

          <section className="keyMetrics">
            <h2>Key Values</h2>
            <div>
              {Object.entries(data["keyMetrics"] ?? {}).map(
                ([key, value]: any) => {
                  const config = metricsDataMap[key];
                  if (config) {
                    return (
                      <KeyMetrics
                        label={config.name}
                        value={{
                          value: value,
                          note: data["keyMetrics"]?.["notes"]?.[config.name],
                        }}
                      />
                    );
                  }
                },
              )}
            </div>
          </section>
        </div>

        <section className="results-news">
          <h2>Recent News</h2>
          <div
            className="results-news-section"
            ref={ref}
            {...handlers}
            onDragStart={(e) => e.preventDefault()}
            onClickCapture={(e) => {
              if (drag.current.moved) e.preventDefault();
            }}
          >
            {news?.length ? (
              news.slice(0, 12).map((article: any, i: number) => (
                <a
                  key={i}
                  target="_blank"
                  rel="noopener noreferrer"
                  href={article["url"]}
                >
                  <NewsCard news={article} />
                </a>
              ))
            ) : (
              <p>No recent news.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
