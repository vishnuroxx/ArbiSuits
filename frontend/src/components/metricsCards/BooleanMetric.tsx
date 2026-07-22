import {
  formatPercentage,
  formatNumber,
  formatCurrency,
  PERCENTAGE_METRICS,
  NUMERIC_METRICS,
  STRING_METRICS,
} from "../../utils/format";

export default function BooleanMetric({ label, value }: any) {
  const displayVal = PERCENTAGE_METRICS.includes(label)
    ? formatPercentage(value[1])
    : NUMERIC_METRICS.includes(label)
      ? formatNumber(value[1])
      : STRING_METRICS.includes(label)
        ? value[1]
        : formatCurrency(value[1]);

  return (
    <div className="card">
      <p className="card-label" key={label}>
        {" "}
        {label}
      </p>
      {value[0] ? (
        <p className="card-value">✓ Pass</p>
      ) : (
        <div>
          <p className="card-value">✗ Fail</p>
          <p className="card-value-information">{String(displayVal)}</p>
        </div>
      )}
    </div>
  );
}
