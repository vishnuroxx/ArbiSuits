import BooleanMetric from "./metricsCards/BooleanMetric";
import KeyMetrics from "./metricsCards/KeyMetric";
import Metric from "./metricsCards/Metric";
import StockInformationPanel from "./Panels/StockInformationPanel";

export default function StockDataCard({
  data,
  setSettingsOpen,
  setIsNewsOpen,
}: any) {
  return (
    <div className="data-cards">
      <div className="stock-data-buttons">
        <button onClick={() => setIsNewsOpen(true)} className="news-button">
          Recent News
        </button>

        <button
          onClick={() => setSettingsOpen(true)}
          className="settings-button"
        >
          Configure Filters
        </button>
      </div>
      <StockInformationPanel data={data["qualitativeMetrics"]} />
      <section className="booleanMetrics">
        <h2>Quality Checks</h2>
        <div>
          {Object.entries(data["booleanMetrics"]).map(([key, value]: any) => (
            <BooleanMetric label={key} value={value} />
          ))}
        </div>
      </section>

      <section className="keyMetrics">
        <h2>Key Values</h2>
        <div>
          {Object.entries(data["keyMetrics"]).map(([key, value]: any) => (
            <KeyMetrics label={key} value={value} />
          ))}
        </div>
      </section>

      <section className="metrics">
        <h2>Metrics</h2>
        <div>
          {Object.entries(data["overallMetrics"]).map(([key, value]: any) => (
            <Metric label={key} value={value} />
          ))}
        </div>
      </section>
    </div>
  );
}
