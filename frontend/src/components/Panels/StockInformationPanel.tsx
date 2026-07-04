import InformationCard from "../metricsCards/InfromationCard";
import { metricsDataMap } from "../record_mappings/mappings";

export default function StockInformationPanel({ data }: any) {
  return (
    <section className="stock-info-panel">
      <h2>Stock Information</h2>
      <div>
        {Object.entries(data).map(([key, value]: any) => {
          const config = metricsDataMap[key];
          if (config)
            return <InformationCard label={config.name} value={value} />;
        })}
      </div>
    </section>
  );
}
