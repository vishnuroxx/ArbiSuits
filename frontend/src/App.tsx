import "./App.css";
import "./components/NavBar.tsx";
import "./components/LandingBody.tsx";
import NavBar from "./components/NavBar.tsx";
import LandingBody from "./components/LandingBody.tsx";
import { useState } from "react";
import StockDataCard from "./components/StockDataCard.tsx";
import SettingsPanel from "./components/SettingsPanel.tsx";

function App() {
  const [data, setData] =
    useState(/*{
    keyMetrics: {
      EPV: { name: "EPV", value: 21875828054.424988, note: "NIL" },
      EV: { name: "EV", value: 1658122634800, note: "NIL" },
      ROIC: { name: "ROIC", value: 0.15, note: "NIL" },
      OROIC: { name: "OROIC", value: 0.15, note: "NIL" },
    },
    overallMetrics: {
      "Current Market Cap": 1628442634800,
      "Estimated Intangibles": 65423000000.0,
      "Average Interest Expense": 281200000.0,
      "Average EBIT": 9141800000.0,
      "Average Debt": 9238600000.0,
      "Prevailing Debt": 46193000000,
      "Adjusted Assets": 116053800000.0,
      "Prevailing Investment Capital": 37423000000,
      "Total Liabilities": 54941000000,
      "Prevailing Equity": 82865000000,
      "Prevailing Cash": 16513000000,
      "Owners Earnings": 1552353562.0,
      "Maintenance Capex": 2184446438.0,
      "Estimated Reproduction Value": 181476800000.0,
      "Market Value": 1683383634800,
      "Margin of Safety": 0,
    },
    booleanMetrics: {
      "Sufficient Current Ratio": [true, 2.1644068865485275],
      "Reasonable Price to Earnings Ratio": [false, 382.2738534528203],
      "Conservatively Financed": [true, 0.060781098065396284],
      "No Losses": [true, null],
      "Consistent Growth": [false, 0.0312],
    },
  }*/);

  const [isSettingsOpen, setSettingsOpen] = useState(false);

  const [settings, setSettings] = useState({
    taxRate: 0.38,
    costOfEquity: 0.1,
    RNDmultiplier: 10,
    SGAmultiplier: 5,
    currentRatioSensitivity: 1.5,
    priceToEarningsRatioSensitivity: 30,
    debtToAssetsRatio: 0.25,
  });

  const [ticker, setTicker] = useState("");

  const [toSpin, setSpinner] = useState(false);

  async function handleAnalysis() {
    try {
      setSpinner(true);
      if (ticker) {
        const response = await fetch(`/analyseTicker`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ticker, settings }),
        });

        const data = await response.json();
        setData(data);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setSpinner(false);
    }
  }

  return (
    <>
      <NavBar />
      {data ? (
        <StockDataCard data={data} setSettingsOpen={setSettingsOpen} />
      ) : (
        <LandingBody
          setSettingsOpen={setSettingsOpen}
          setTicker={setTicker}
          toSpin={toSpin}
          handleAnalysis={handleAnalysis}
        />
      )}

      {isSettingsOpen && (
        <SettingsPanel
          data={data}
          settings={settings}
          setSettings={setSettings}
          setSettingsOpen={setSettingsOpen}
          handleAnalysis={handleAnalysis}
          toSpin={toSpin}
        />
      )}
    </>
  );
}

export default App;
