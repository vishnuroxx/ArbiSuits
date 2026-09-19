import { useTotalValue } from "../../portfolio/store";
import { formatCurrency } from "../../utils/format";

export default function BasicMetrics() {
  const total = useTotalValue();
  return (
    <section className="basic-metrics">
      <div className="metric-tile">
        <span className="metric-label">Total value</span>
        <span className="metric-value">{formatCurrency(total)}</span>
      </div>
    </section>
  );
}
