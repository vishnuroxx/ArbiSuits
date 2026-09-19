import { useEffect, useMemo, useState } from "react";
import { formatPercentage } from "../utils/format";
import { getScreenerData } from "../api";
import rawTickers from "../public/failed_tickers.txt?raw";

export default function Screener({
  setScreener,
  setScreenerData,
  screenerData,
  toSpin,
  ticker,
  setTicker,
}: any) {
  const [query, setQuery] = useState("");
  const [failed_tickers, setFailedTickers] = useState<String[]>([]);
  useEffect(() => {
    if (!screenerData) {
      getScreenerData().then(setScreenerData).catch(console.error);
    }

    setFailedTickers(
      rawTickers
        .split(/\r?\n/)
        .map((ticker) => ticker.trim())
        .filter((ticker) => ticker != ""),
    );
  }, []);

  const filtered = useMemo(() => {
    if (!screenerData) return [];
    const q = query.trim().toLowerCase();
    if (!q) return screenerData;
    return screenerData.filter(
      (s: any) =>
        s["ticker_id"]?.toLowerCase().includes(q) ||
        s["company_name"]?.toLowerCase().includes(q),
    );
  }, [screenerData, query]);

  return (
    <div className="Screener">
      <div className="screener-header">
        <button className="btn-secondary screener-back" onClick={() => setScreener(false)}>
          ← Back
        </button>
        <h1 className="screener-title">Screener</h1>
        <div className="screener-search">
          <svg
            className="screener-search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticker or company…"
            aria-label="Search screener"
          />
          {query && (
            <button
              type="button"
              className="screener-clear"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              ✕
            </button>
          )}
        </div>
      </div>
      <p className="screener-subtitle">
        Screened stocks ranked by margin of safety, the gap between earnings power and market price.
      </p>

      <div className="screener-grid">
        {filtered.map((stock: any) => (
          <div className="screener-card" key={stock["ticker_id"]}>
            <div className="screener-card-head">
              <span className="screener-card-ticker">{stock["ticker_id"]}</span>
            </div>
            <span className="screener-card-name">{stock["company_name"]}</span>
            <span className={`screener-card-mos ${stock["margin_of_safety"] >= 0 ? "pos" : "neg"}`}>
              {formatPercentage(stock["margin_of_safety"])}
            </span>
            <button
              onClick={() => setTicker(stock["ticker_id"])}
              type="button"
              className="btn-secondary screener-card-btn"
            >
              {toSpin && ticker === stock["ticker_id"] ? (
                <span className="spinner" />
              ) : (
                "View Analysis"
              )}
            </button>
          </div>
        ))}

        {failed_tickers.map((t) => (
          <div className="screener-card screener-card-unavailable" key={`unavailable-${t}`}>
            <div className="screener-card-head">
              <span className="screener-card-ticker">{t}</span>
            </div>
            <span className="screener-card-name">Unavailable</span>
          </div>
        ))}

        {screenerData && filtered.length === 0 && (
          <p className="screener-empty">No matches{query && ` for "${query}"`}</p>
        )}
      </div>
    </div>
  );
}
