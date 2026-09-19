import { useEffect, useState } from "react";
import { getSpyHistory, type SpyHistory } from "../../api";
import SpyReturnsChart from "./SpyReturnsChart";

export default function StockGraphReturns() {
  const [history, setHistory] = useState<SpyHistory | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    getSpyHistory()
      .then((data) => {
        if (!cancelled) setHistory(data);
      })
      .catch(() => {
        if (!cancelled) setHistory(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="stock-graph-returns">
      <h2>S&amp;P 500</h2>
      {history === undefined && <p className="panel-loading">Loading chart…</p>}
      {history === null && <p className="panel-loading">Couldn't load SPY price history.</p>}
      {history && <SpyReturnsChart dates={history.dates} closes={history.closes} />}
    </section>
  );
}
