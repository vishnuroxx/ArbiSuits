import BooleanMetric from "./metricsCards/BooleanMetric";
import KeyMetrics from "./metricsCards/KeyMetric";
import Metric from "./metricsCards/Metric";
import StockInformationPanel from "./Panels/StockInformationPanel";
import StockCarousel from "./StockCarousel";
import { metricsDataMap } from "./record_mappings/mappings";

export default function StockDataCard({ data, onSelect }: any) {
  return (
    <div className="data-cards">
      <StockCarousel onSelect={onSelect} />

      <div className="dashboard-content">
        <StockInformationPanel data={data["qualitativeMetrics"]} />

        <section className="booleanMetrics">
          <h2>Quality Checks</h2>
          <div>
            {Object.entries(data["booleanMetrics"]).map(([key, value]: any) => {
              const config = metricsDataMap[key];
              if (config && config.type == "boolean") {
                return (
                  <BooleanMetric
                    label={config.name}
                    value={[value, data["booleanMetrics"][config.value_key]]}
                  />
                );
              }
            })}
          </div>
        </section>

        <div className="bottom-row">
          <section className="metrics">
            <h2>Metrics</h2>
            <div>
              {Object.entries(data["overallMetrics"]).map(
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
              {Object.entries(data["keyMetrics"]).map(([key, value]: any) => {
                const config = metricsDataMap[key];
                if (config) {
                  return (
                    <KeyMetrics
                      label={config.name}
                      value={{
                        value: value,
                        note: data["keyMetrics"]["notes"][config.name],
                      }}
                    />
                  );
                }
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
