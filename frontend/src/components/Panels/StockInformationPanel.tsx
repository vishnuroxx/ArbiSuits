import InformationCard from "../metricsCards/InfromationCard";

export default function StockInformationPanel({ data }: any) {
  return (
    <section className="stock-info-panel">
      <h2>Stock Information</h2>
      <div>
        {Object.entries(data).map(([key, value]: any) => (
          <InformationCard label={key} value={value} />
        ))}
      </div>
    </section>
  );
}
