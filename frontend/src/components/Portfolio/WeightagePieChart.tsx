import { useEffect } from "react";
import { categoryColor } from "../../portfolio/categoryColor";
import { roundWeightsToPercent, weightLimits, type Weights } from "../../portfolio/rebalance";
import { useTotalValue } from "../../portfolio/store";
import { clearWeightPreview, useWeightPreview } from "../../portfolio/weightPreview";
import { formatCurrency } from "../../utils/format";

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Returns where each category's slice of the donut starts and how long it is, along the circle. */
function arcsOf(weights: Weights): { category: string; length: number; offset: number }[] {
  let offset = 0;
  return [...weights].map(([category, weight]) => {
    const arc = { category, length: weight * CIRCUMFERENCE, offset };
    offset += arc.length;
    return arc;
  });
}

interface WeightRowProps {
  category: string;
  color: string;
  weight: number;
  displayPercent: number;
  limits: { min: number; max: number };
  canMove: boolean;
  onChange: (weight: number) => void;
}

function WeightRow({ category, color, weight, displayPercent, limits, canMove, onChange }: WeightRowProps) {
  const percent = Math.round(weight * 100);
  const min = Math.round(limits.min * 100);
  const max = Math.floor(limits.max * 100 + 1e-9);
  const value = Math.min(max, Math.max(min, percent));
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 100;

  return (
    <div className="weightage-legend-row">
      <span className="cat-dot" style={{ background: color }} />
      <span className="name" title={category}>{category}</span>
      <input
        className="weightage-slider"
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        disabled={!canMove}
        aria-label={`${category} share`}
        aria-valuetext={`${displayPercent}%`}
        style={{ background: `linear-gradient(to right, var(--accent) ${fill}%, var(--border-strong) ${fill}%)` }}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
      />
      <span className="pct">{displayPercent}%</span>
    </div>
  );
}

/**
 * Shows how the portfolio is split across categories, and lets the user drag the split.
 *
 * Dragging a slider only previews the new split (the other categories shrink or grow in proportion).
 * Apply then rebalances the holdings to it: each category's quantities change by one common factor,
 * keeping the entry prices and the portfolio's total value. Reset drops the preview.
 */
export default function WeightagePieChart() {
  const total = useTotalValue();
  const { actual, shown, pending, drag, apply, reset } = useWeightPreview();

  // A split that was never applied is not kept for when the card comes back.
  useEffect(() => clearWeightPreview, []);

  const categories = [...actual.keys()];
  const canMove = categories.length > 1;
  const displayPercents = roundWeightsToPercent(shown);

  return (
    <section className="weightage-pie-chart">
      <div className="weightage-header">
        <h2>Portfolio Weightage</h2>
        {categories.length > 0 && (
          <span className="weightage-caption">{canMove ? "Drag to rebalance" : "Add another category to rebalance"}</span>
        )}
      </div>

      <div className="weightage-body">
        <div className="weightage-donut-wrap">
          <svg viewBox="0 0 128 128" width="128" height="128" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="var(--surface-2)" strokeWidth="16" />
            {arcsOf(shown).map(({ category, length, offset }) => (
              <circle
                key={category}
                cx="64"
                cy="64"
                r={RADIUS}
                fill="none"
                stroke={categoryColor(category, categories)}
                strokeWidth="16"
                strokeDasharray={`${length} ${CIRCUMFERENCE - length}`}
                strokeDashoffset={-offset}
              />
            ))}
          </svg>
          <div className="weightage-donut-center">
            <span className="amt">{formatCurrency(total)}</span>
            <span className="lbl">Total</span>
          </div>
        </div>

        <div className="weightage-legend">
          {categories.map((category) => (
            <WeightRow
              key={category}
              category={category}
              color={categoryColor(category, categories)}
              weight={shown.get(category) ?? 0}
              displayPercent={displayPercents.get(category) ?? 0}
              limits={weightLimits(shown, category)}
              canMove={canMove}
              onChange={(weight) => drag(category, weight)}
            />
          ))}
        </div>
      </div>

      {canMove && <p className="weightage-note">Adjusting a slider rebalances the others proportionally.</p>}

      {pending && (
        <div className="weightage-actions">
          <p className="weightage-preview">
            Applying changes each holding's quantity. Entry prices stay the same, and the total stays{" "}
            {formatCurrency(total)}.
          </p>
          <button type="button" className="btn btn-ghost" onClick={reset}>
            Reset
          </button>
          <button type="button" className="btn btn-primary" onClick={apply}>
            Apply
          </button>
        </div>
      )}
    </section>
  );
}
