import { formatCurrency } from "../utils/format";

export interface ChartSeries {
  label: string;
  values: (number | null)[];
  color: string;
}

const H = 100; // svg height in viewBox units (width is 100; scaled non-uniformly to fit)
const PAD = 4; // top/bottom breathing room in viewBox units
const BAR_GAP = 2; // surface gap between adjacent bars (dataviz mark spec)

export function makeScale(values: number[], height = H, pad = PAD) {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 1;
  const top = pad;
  const bottom = height - pad;
  const y = (v: number) => bottom - ((v - min) / span) * (bottom - top);
  const zeroY = y(0);
  const bar = (v: number) => {
    const vy = y(v);
    return { y: Math.min(vy, zeroY), height: Math.abs(vy - zeroY) };
  };
  return { zeroY, bar };
}

export default function FinancialsChart({
  series,
  years,
  currency,
}: {
  series: ChartSeries[];
  years: string[];
  currency: string;
}) {
  const scale = makeScale(
    series.flatMap((s) => s.values.filter((v): v is number => v != null)),
  );

  const groupWidth = 100 / years.length;
  const barWidth = groupWidth / (series.length + 1);

  return (
    <div className="financials-chart">
      <div className="financials-legend">
        {series.map((s) => (
          <span key={s.label}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      {/* preserveAspectRatio="none" stretches the box to any width; no text/round marks
          live inside it, so nothing distorts. Year labels sit in an aligned HTML row. */}
      <svg
        className="financials-plot"
        viewBox={`0 0 100 ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Financial statement bar chart by year"
      >
        <line
          className="financials-baseline"
          x1="0"
          x2="100"
          y1={scale.zeroY}
          y2={scale.zeroY}
          vectorEffect="non-scaling-stroke"
        />
        {years.map((year, yi) =>
          series.map((s, si) => {
            const value = s.values[yi];
            if (value == null) return null;
            const { y, height } = scale.bar(value);
            const x = yi * groupWidth + barWidth * (si + 0.5) + BAR_GAP / 2;
            return (
              <rect
                key={`${year}-${s.label}`}
                x={x}
                y={y}
                width={barWidth - BAR_GAP}
                height={height}
                fill={s.color}
              >
                <title>{`${year} · ${s.label}: ${formatCurrency(value, currency)}`}</title>
              </rect>
            );
          }),
        )}
      </svg>

      <div className="financials-xaxis">
        {years.map((year) => (
          <span key={year}>{year}</span>
        ))}
      </div>
    </div>
  );
}
