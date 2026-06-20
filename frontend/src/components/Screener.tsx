import { useEffect } from "react";
import { formatPercentage } from "../utils/format";
import { getScreenerData } from "../api";

export default function Screener({
  setScreener,
  setScreenerData,
  screenerData,
  toSpin,
  setTicker,
}: any) {
  useEffect(() => {
    if (!screenerData) getScreenerData().then(setScreenerData).catch(console.error);
  }, []);
  return (
    <div className="Screener">
      <div className="screener-header">
        <button className="screener-button" onClick={() => setScreener(false)}>
          Go back
        </button>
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
            {screenerData &&
              screenerData.map((stock: any) => (
                <tr key={stock["ticker_id"]}>
                  <td>{stock["ticker_id"]}</td>
                  <td>{stock["company_name"]}</td>
                  <td className={stock["margin_of_safety"] >= 0 ? "pos" : "neg"}>
                    {formatPercentage(stock["margin_of_safety"])}
                  </td>
                  <td>
                    <button
                      onClick={() => {
                        setTicker(stock["ticker_id"]);
                      }}
                      type="button"
                      className="input-button"
                      disabled={toSpin}
                    >
                      {toSpin ? <span className="spinner" /> : "View Analysis"}
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
