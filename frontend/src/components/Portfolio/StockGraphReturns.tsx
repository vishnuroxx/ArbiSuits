import { useEffect, useMemo, useState } from "react";
import { loadSpyHistory } from "../../portfolio/loadSpyHistory";
import {
  buildSpyChartModel,
  DEFAULT_RANGE,
  formatSignedPercent,
  RANGE_OPTIONS,
  todayIso,
  type PriceHistory,
  type RangeKey,
} from "../../portfolio/spyChart";
import RangeSelector from "./RangeSelector";
import SpyReturnsChart from "./SpyReturnsChart";

export interface StockGraphReturnsProps {
  /** Portfolio creation date as YYYY-MM-DD. Defaults to today until portfolios record a creation date. */
  createdAt?: string;
}

export default function StockGraphReturns({ createdAt }: StockGraphReturnsProps) {
  const [history, setHistory] = useState<PriceHistory | null | undefined>(undefined);
  const [range, setRange] = useState<RangeKey>(DEFAULT_RANGE);
  const created = createdAt ?? todayIso();

  useEffect(() => {
    let cancelled = false;
    loadSpyHistory((data) => {
      if (!cancelled) setHistory(data);
    }).catch(() => {
      if (!cancelled) setHistory(null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const model = useMemo(
    () => (history ? buildSpyChartModel(history, range, created) : null),
    [history, range, created],
  );
  const description = RANGE_OPTIONS.find((option) => option.key === range)?.description ?? "";

  return (
    <section className="stock-graph-returns">
      <header className="stock-graph-header">
        <div>
          <h2>Analysis</h2>
          <p className="stock-graph-subtitle">S&amp;P 500 · {description}</p>
        </div>
        <div className="stock-graph-controls">
          {model && (
            <span className="stock-graph-legend">
              <span className="stock-graph-legend-dot" aria-hidden="true" />
              S&amp;P 500
              <strong className={model.totalReturn < 0 ? "is-negative" : "is-positive"}>
                {formatSignedPercent(model.totalReturn, 1)}
              </strong>
            </span>
          )}
          <RangeSelector value={range} onChange={setRange} />
        </div>
      </header>

      {history === undefined && <p className="panel-loading">Loading chart…</p>}
      {history === null && <p className="panel-loading">Couldn't load SPY price history.</p>}
      {history && !model && <p className="panel-loading">Not enough price history for this range.</p>}
      {model && (
        <SpyReturnsChart
          model={model}
          ariaLabel={`S&P 500 return over the ${description}: ${formatSignedPercent(model.totalReturn, 1)}`}
        />
      )}
    </section>
  );
}
