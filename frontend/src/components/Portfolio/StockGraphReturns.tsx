import { useEffect, useMemo, useState } from "react";
import { parseHoldings } from "../../portfolio/domain";
import { loadPortfolioHistory } from "../../portfolio/loadPortfolioHistory";
import { loadSpyHistory } from "../../portfolio/loadSpyHistory";
import type { PriceHistory } from "../../portfolio/priceHistory";
import { describeWeights } from "../../portfolio/rebalance";
import {
  buildChartModel,
  DEFAULT_RANGE,
  formatSignedPercent,
  RANGE_OPTIONS,
  todayIso,
  type ChartModel,
  type ChartSeries,
  type RangeKey,
} from "../../portfolio/returnsChart";
import { useHoldingsFingerprint } from "../../portfolio/store";
import { useWeightPreview } from "../../portfolio/weightPreview";
import RangeSelector from "./RangeSelector";
import ReturnsChart from "./ReturnsChart";

const SERIES_LABELS: Record<string, string> = { portfolio: "Your portfolio", spy: "S&P 500" };

/** A graph's loaded points: undefined while loading, null if loading failed. */
type Loaded = PriceHistory | null | undefined;

interface PortfolioLoad {
  /** The holdings the history was loaded for, so a result for old holdings is never shown for new ones. */
  fingerprint: string;
  history: PriceHistory | null;
}

/** Returns the name of what the chart compares, e.g. "Your portfolio vs. the S&P 500". */
function chartTitle(model: ChartModel | null): string {
  const ids = model?.lines.map((line) => line.id) ?? [];
  if (ids.includes("portfolio") && ids.includes("spy")) return "Your portfolio vs. the S&P 500";
  return ids.includes("portfolio") ? "Your portfolio" : "S&P 500";
}

/** Returns the short messages to show under the chart: what is still loading, what failed, what is missing. */
function statusNotes(model: ChartModel | null, spy: Loaded, portfolio: Loaded, hasHoldings: boolean): string[] {
  const loadingSpy = spy === undefined;
  const loadingPortfolio = hasHoldings && portfolio === undefined;
  const notes: string[] = [];
  if (loadingSpy || loadingPortfolio) {
    if (!model) notes.push("Loading chart…");
    else notes.push(loadingSpy ? "Loading S&P 500…" : "Loading your portfolio…");
  }
  if (spy === null) notes.push("Couldn't load SPY price history.");
  if (hasHoldings && portfolio === null) notes.push("Couldn't load your portfolio history.");
  if (portfolio && portfolio.dates.length === 0) notes.push("No price history found for your holdings.");
  if (!model && notes.length === 0) notes.push("Not enough price history for this range.");
  return notes;
}

export interface StockGraphReturnsProps {
  /** Portfolio creation date as YYYY-MM-DD. Defaults to today until portfolios record a creation date. */
  createdAt?: string;
}

export default function StockGraphReturns({ createdAt }: StockGraphReturnsProps) {
  const [spyHistory, setSpyHistory] = useState<Loaded>(undefined);
  const [portfolioLoad, setPortfolioLoad] = useState<PortfolioLoad | null>(null);
  const [range, setRange] = useState<RangeKey>(DEFAULT_RANGE);
  const created = createdAt ?? todayIso();
  const { pending: previewedSplit } = useWeightPreview();

  const fingerprint = useHoldingsFingerprint();
  const holdings = useMemo(() => parseHoldings(fingerprint), [fingerprint]);
  const hasHoldings = holdings.length > 0;
  const portfolioHistory: Loaded =
    hasHoldings && portfolioLoad?.fingerprint === fingerprint ? portfolioLoad.history : undefined;

  useEffect(() => {
    let cancelled = false;
    loadSpyHistory((data) => {
      if (!cancelled) setSpyHistory(data);
    }).catch(() => {
      if (!cancelled) setSpyHistory(null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hasHoldings) return;
    let cancelled = false;
    loadPortfolioHistory(holdings, (data) => {
      if (!cancelled) setPortfolioLoad({ fingerprint, history: data });
    }).catch(() => {
      if (!cancelled) setPortfolioLoad({ fingerprint, history: null });
    });
    return () => {
      cancelled = true;
    };
  }, [hasHoldings, holdings, fingerprint]);

  const model = useMemo(() => {
    const series: ChartSeries[] = [];
    if (portfolioHistory) series.push({ id: "portfolio", history: portfolioHistory });
    if (spyHistory) series.push({ id: "spy", history: spyHistory });
    return buildChartModel(series, range, created);
  }, [portfolioHistory, spyHistory, range, created]);

  const description = RANGE_OPTIONS.find((option) => option.key === range)?.description ?? "";
  const title = chartTitle(model);
  const returnsSummary = model?.lines
    .map((line) => `${SERIES_LABELS[line.id] ?? line.id} ${formatSignedPercent(line.totalReturn, 1)}`)
    .join(", ");

  return (
    <section className="stock-graph-returns">
      <header className="stock-graph-header">
        <div>
          <h2>Analysis</h2>
          <p className="stock-graph-subtitle">
            {title} · {description}
          </p>
        </div>
        <div className="stock-graph-controls">
          {model?.lines.map((line) => (
            <span key={line.id} className="stock-graph-legend">
              <span className={`stock-graph-legend-dot is-${line.id}`} aria-hidden="true" />
              {SERIES_LABELS[line.id] ?? line.id}
              <strong className={line.totalReturn < 0 ? "is-negative" : "is-positive"}>
                {formatSignedPercent(line.totalReturn, 1)}
              </strong>
            </span>
          ))}
          <RangeSelector value={range} onChange={setRange} />
        </div>
      </header>

      {previewedSplit && (
        <p className="stock-graph-preview-note" role="status">
          Previewing {describeWeights(previewedSplit)}. This chart still shows your current holdings. Press Apply in Portfolio
          Weightage to update it.
        </p>
      )}
      {model && <ReturnsChart model={model} ariaLabel={`${title} over the ${description}: ${returnsSummary}`} />}
      {statusNotes(model, spyHistory, portfolioHistory, hasHoldings).map((note) => (
        <p key={note} className="panel-loading">
          {note}
        </p>
      ))}
    </section>
  );
}
