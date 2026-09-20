import type { ChartModel } from "../../portfolio/returnsChart";

const LABEL_ALIGN_END_FROM = 75;
const LABEL_ALIGN_START_UNTIL = 25;

/** Keeps the marker label inside the plot: left-aligned near the left edge, right-aligned near the right. */
function markerAlignment(x: number): "start" | "center" | "end" {
  if (x >= LABEL_ALIGN_END_FROM) return "end";
  if (x <= LABEL_ALIGN_START_UNTIL) return "start";
  return "center";
}

export interface ReturnsChartProps {
  model: ChartModel;
  ariaLabel: string;
}

export default function ReturnsChart({ model, ariaLabel }: ReturnsChartProps) {
  const { lines, yTicks, xTicks, createdMarker } = model;
  // The first line is the one the reader cares about most, so it is drawn last, on top of the others.
  const drawOrder = [...lines];

  return (
    <div className="returns-chart" role="img" aria-label={ariaLabel}>
      <div className="returns-yaxis" aria-hidden="true">
        {yTicks.map((tick) => (
          <span
            key={tick.label}
            className="returns-ylabel"
            style={{ top: `${tick.y}%` }}
          >
            {tick.label}
          </span>
        ))}
      </div>

      <div className="returns-area">
        <svg
          className="returns-plot"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {yTicks.map((tick) => (
            <line
              key={tick.label}
              className="returns-grid"
              x1={0}
              x2={100}
              y1={tick.y}
              y2={tick.y}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {createdMarker && (
            <line
              className="returns-marker"
              x1={createdMarker.x}
              x2={createdMarker.x}
              y1={0}
              y2={100}
              vectorEffect="non-scaling-stroke"
            />
          )}
          {drawOrder.map((line) => (
            <polyline
              key={line.id}
              className={`returns-line is-${line.id}`}
              points={line.points.map((p) => `${p.x},${p.y}`).join(" ")}
              fill="none"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        {createdMarker && (
          <span
            className={`returns-marker-label is-${markerAlignment(createdMarker.x)}`}
            style={{ left: `${createdMarker.x}%` }}
          >
            portfolio created · {createdMarker.dateLabel}
          </span>
        )}
        {drawOrder.map((line) => {
          const last = line.points[line.points.length - 1];
          return (
            <span
              key={line.id}
              className={`returns-dot is-${line.id}`}
              style={{ left: `${last.x}%`, top: `${last.y}%` }}
            />
          );
        })}
      </div>

      <div className="returns-xaxis" aria-hidden="true">
        {xTicks.map((tick) => (
          <span
            key={tick.x}
            className="returns-xlabel"
            style={{ left: `${tick.x}%` }}
          >
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  );
}
