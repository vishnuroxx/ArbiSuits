import type { SpyChartModel } from "../../portfolio/spyChart";

const LABEL_ALIGN_END_FROM = 75;
const LABEL_ALIGN_START_UNTIL = 25;

/** Keeps the marker label inside the plot: left-aligned near the left edge, right-aligned near the right. */
function markerAlignment(x: number): "start" | "center" | "end" {
  if (x >= LABEL_ALIGN_END_FROM) return "end";
  if (x <= LABEL_ALIGN_START_UNTIL) return "start";
  return "center";
}

export interface SpyReturnsChartProps {
  model: SpyChartModel;
  ariaLabel: string;
}

export default function SpyReturnsChart({ model, ariaLabel }: SpyReturnsChartProps) {
  const { points, yTicks, xTicks, createdMarker } = model;
  const lastPoint = points[points.length - 1];
  const linePoints = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="spy-returns-chart" role="img" aria-label={ariaLabel}>
      <div className="spy-returns-yaxis" aria-hidden="true">
        {yTicks.map((tick) => (
          <span key={tick.label} className="spy-returns-ylabel" style={{ top: `${tick.y}%` }}>
            {tick.label}
          </span>
        ))}
      </div>

      <div className="spy-returns-area">
        <svg className="spy-returns-plot" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {yTicks.map((tick) => (
            <line
              key={tick.label}
              className="spy-returns-grid"
              x1={0}
              x2={100}
              y1={tick.y}
              y2={tick.y}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {createdMarker && (
            <line
              className="spy-returns-marker"
              x1={createdMarker.x}
              x2={createdMarker.x}
              y1={0}
              y2={100}
              vectorEffect="non-scaling-stroke"
            />
          )}
          <polyline className="spy-returns-line" points={linePoints} fill="none" vectorEffect="non-scaling-stroke" />
        </svg>

        {createdMarker && (
          <span
            className={`spy-returns-marker-label is-${markerAlignment(createdMarker.x)}`}
            style={{ left: `${createdMarker.x}%` }}
          >
            portfolio created · {createdMarker.dateLabel}
          </span>
        )}
        <span className="spy-returns-dot" style={{ left: `${lastPoint.x}%`, top: `${lastPoint.y}%` }} />
      </div>

      <div className="spy-returns-xaxis" aria-hidden="true">
        {xTicks.map((tick) => (
          <span key={tick.x} className="spy-returns-xlabel" style={{ left: `${tick.x}%` }}>
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  );
}
