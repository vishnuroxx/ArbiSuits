import { useEffect, useMemo, useState } from "react";
import { formatPercentage } from "../utils/format";
import { getScreenerData } from "../api";

export default function Screener({
  setScreener,
  setScreenerData,
  screenerData,
  toSpin,
  ticker,
  setTicker,
}: any) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!screenerData) {
      getScreenerData().then(setScreenerData).catch(console.error);
      console.log(screenerData);
    }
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
        <button className="screener-button" onClick={() => setScreener(false)}>
          Go back
        </button>
        <div className="screener-search">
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
      <div className="screener-body">
        <table className="screener-table">
          <thead>
            <tr>
              <th>Ticker</th>
              <th>Company Name</th>
              <th>Margin Of Safety</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((stock: any) => (
              <tr key={stock["ticker_id"]}>
                <td>{stock["ticker_id"]}</td>
                <td>{stock["company_name"]}</td>
                <td className={stock["margin_of_safety"] >= 0 ? "pos" : "neg"}>
                  {formatPercentage(stock["margin_of_safety"])}
                </td>
                <td>
                  <button
                    onClick={() => setTicker(stock["ticker_id"])}
                    type="button"
                    className="input-button"
                  >
                    {toSpin && ticker === stock["ticker_id"] ? (
                      <span className="spinner" />
                    ) : (
                      "View Analysis"
                    )}
                  </button>
                </td>
              </tr>
            ))}
            {screenerData && filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="screener-empty">
                  No matches{query && ` for “${query}”`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
