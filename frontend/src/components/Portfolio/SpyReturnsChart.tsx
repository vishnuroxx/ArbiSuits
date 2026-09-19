import { formatCurrency } from "../../utils/format";

const H = 100;
const PAD = 4;

/** Maps a close price to a y-coordinate in viewBox units. */
export function makeReturnsScale(closes: number[], height = H, pad = PAD) {
  const max = Math.max(...closes);
  const min = Math.min(...closes);
  const span = max - min || 1;
  const top = pad;
  const bottom = height - pad;
  return (price: number) => bottom - ((price - min) / span) * (bottom - top);
}

/** Maps a data index to an x-coordinate (0–100) across the fixed window. */
export function xForIndex(index: number, count: number): number {
  if (count <= 1) return 0;
  return (index / (count - 1)) * 100;
}

export interface SpyReturnsChartProps {
  dates: string[];
  closes: number[];
}

export default function SpyReturnsChart({ dates, closes }: SpyReturnsChartProps) {
  const toY = makeReturnsScale(closes);
  const points = closes.map((price, i) => `${xForIndex(i, closes.length)},${toY(price)}`).join(" ");

  const firstYear = dates[0]?.slice(0, 4);
  const lastYear = dates[dates.length - 1]?.slice(0, 4);
  const startX = xForIndex(0, closes.length);

  return (
    <div className="spy-returns-chart">
      <svg
        className="spy-returns-plot"
        viewBox={`0 0 100 ${H}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="SPY price over the last 10 years"
      >
        <line
          className="spy-returns-start-marker"
          x1={startX}
          x2={startX}
          y1={PAD}
          y2={H - PAD}
          vectorEffect="non-scaling-stroke"
        />
        <polyline
          className="spy-returns-line"
          points={points}
          fill="none"
          vectorEffect="non-scaling-stroke"
        >
          <title>{`SPY: ${formatCurrency(closes[closes.length - 1] ?? 0)}`}</title>
        </polyline>
      </svg>
      <div className="spy-returns-xaxis">
        <span>{firstYear}</span>
        <span>{lastYear}</span>
      </div>
    </div>
  );
}
