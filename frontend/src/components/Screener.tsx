import { useEffect } from "react";
import { formatPercentage } from "../utils/format";

export default function Screener({
  setScreener,
  setScreenerData,
  screenerData,
  handleAnalysis,
  toSpin,
  setTicker,
}: any) {
  useEffect(() => {
    async function fetchData() {
      if (!screenerData) {
        const response = await fetch("/getScreenerData");
        if (response.ok) {
          const data = await response.json();
          setScreenerData(data);
        }
      }
    }
    fetchData();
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
          <tr>
            <th>Ticker</th>
            <th>Company Name</th>
            <th>Margin Of Safety</th>
            <th>Click to Analyse more</th>
          </tr>
          {screenerData &&
            screenerData.map((stock: any) => (
              <tr>
                <td>{stock["ticker_id"]}</td>
                <td>{stock["company_name"]}</td>
                <td>{formatPercentage(stock["margin_of_safety"])}</td>
                <td>
                  <button
                    onClick={() => {
                      setTicker(stock["ticker_id"]);
                      handleAnalysis();
                    }}
                    type="submit"
                    className="input-button"
                    disabled={toSpin}
                  >
                    {toSpin ? <span className="spinner" /> : "View Analysis"}
                  </button>
                </td>
              </tr>
            ))}
        </table>
      </div>
    </div>
  );
}
