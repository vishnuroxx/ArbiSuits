import {
  formatCurrency,
  formatPercentage,
  PERCENTAGE_METRICS,
} from "../../utils/format";

export default function KeyMetrics({ label, value }: any) {
  const displayVal = PERCENTAGE_METRICS.includes(label)
    ? formatPercentage(value)
    : formatCurrency(value);

  return (
    <div className="card">
      <p className="card-label" key={label}>
        {label}
      </p>

      <p className="card-value">{displayVal}</p>
    </div>
  );
}
