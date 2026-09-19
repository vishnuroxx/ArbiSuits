import { categoryColor } from "../../portfolio/categoryColor";
import { useCategoryWeights, useTotalValue } from "../../portfolio/store";
import { formatCurrency } from "../../utils/format";

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function WeightagePieChart() {
  const weights = useCategoryWeights();
  const total = useTotalValue();
  const categories = weights.map((w) => w.category);

  let offset = 0;

  return (
    <section className="weightage-pie-chart">
      <h2>Portfolio weightage</h2>
      <div className="weightage-body">
        <div className="weightage-donut-wrap">
          <svg viewBox="0 0 128 128" width="128" height="128" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="var(--surface-2)" strokeWidth="16" />
            {weights.map((w) => {
              const length = w.weight * CIRCUMFERENCE;
              const dashoffset = -offset;
              offset += length;
              return (
                <circle
                  key={w.category}
                  cx="64"
                  cy="64"
                  r={RADIUS}
                  fill="none"
                  stroke={categoryColor(w.category, categories)}
                  strokeWidth="16"
                  strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                  strokeDashoffset={dashoffset}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <div className="weightage-donut-center">
            <span className="amt">{formatCurrency(total)}</span>
            <span className="lbl">Total</span>
          </div>
        </div>
        <div className="weightage-legend">
          {weights.map((w) => (
            <div key={w.category} className="weightage-legend-row">
              <span className="cat-dot" style={{ background: categoryColor(w.category, categories) }} />
              <span className="name">{w.category}</span>
              <span className="pct">{Math.round(w.weight * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
