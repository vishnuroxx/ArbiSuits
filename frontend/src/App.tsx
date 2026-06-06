import "./App.css";
import "./components/NavBar.tsx";
import "./components/LandingBody.tsx";
import NavBar from "./components/NavBar.tsx";
import LandingBody from "./components/LandingBody.tsx";
import { useState } from "react";
import StockDataCard from "./components/StockDataCard.tsx";
import SettingsPanel from "./components/SettingsPanel.tsx";
import NewsPanel from "./components/Panels/NewsPanel.tsx";

function App() {
  const [data, setData] = useState({
    keyMetrics: {
      EPV: { name: "EPV", value: 21875828054.424988, note: "NIL" },
      EV: { name: "EV", value: 1498166520000, note: "NIL" },
      ROIC: { name: "ROIC", value: 0.02952557971349814, note: "NIL" },
      OROIC: { name: "OROIC", value: 0.02952557971349814, note: "NIL" },
      "Margin of Safety": {
        name: "Margin of Safety",
        value: -0.9854,
        note: "NIL",
      },
    },
    overallMetrics: {
      "Current Market Cap": 1468486520000,
      ROIC: 0.02952557971349814,
      investedCapital: 77963000000,
      "Estimated Intangibles": 65423000000.0,
      "Average Interest Expense": 281200000.0,
      "Average EBIT": 9141800000.0,
      "Average Debt": 9238600000.0,
      "Prevailing Debt": 46193000000,
      "Adjusted Assets": 116053800000.0,
      "Total Liabilities": 54941000000,
      "Prevailing Equity": 82865000000,
      "Prevailing Cash": 16513000000,
      netPPE: 40643000000,
      netWorkingCapital: 36928000000,
      "Owners Earnings": 1552353562.0,
      "Maintenance Capex": 2184446438.0,
      "Estimated Reproduction Value": 181476800000.0,
      "Market Value": 1523427520000,
    },
    booleanMetrics: {
      "Sufficient Current Ratio": [true, 2.1644068865485275],
      "Reasonable Price to Earnings Ratio": [false, 382.2738534528203],
      "Conservatively Financed": [true, 0.060781098065396284],
      "No Losses": [true, null],
      "Consistent Growth": [false, 0.031200000000000002],
    },
    qualitativeMetrics: {
      "Company Name": "Tesla, Inc.",
      Description:
        "Tesla, Inc. designs, develops, manufactures, leases, and sells electric vehicles, and energy generation and storage systems in the United States, China, and internationally. It operates in two segments, Automotive, and Energy Generation and Storage. The Automotive segment offers electric vehicles, as well as sells automotive regulatory credits; and non-warranty after-sales vehicle, used vehicles, retail merchandise, and vehicle insurance services. This segment also provides sedans and sport utility vehicles through direct and used vehicle sales, a network of Tesla Superchargers, and in-app upgrades; purchase financing and leasing services; services for electric vehicles through its company-owned service locations and Tesla mobile service technicians; and vehicle limited warranties and extended service plans. The Energy Generation and Storage segment engages in the design, manufacture, installation, sale, and leasing of solar energy generation and energy storage products, and related services to residential, commercial, and industrial customers and utilities through its website, stores, and galleries, as well as through a network of channel partners; and provision of service and repairs to its energy product customers, including under warranty, as well as various financing options to its solar customers. The company was formerly known as Tesla Motors, Inc. and changed its name to Tesla, Inc. in February 2017. Tesla, Inc. was incorporated in 2003 and is headquartered in Austin, Texas.",
      Sector: "Consumer Cyclical",
    },
  });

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

  const [ticker, setTicker] = useState("TSLA");

  const [toSpin, setSpinner] = useState(false);

  const [isNewsOpen, setIsNewsOpen] = useState(false);

  const [news, setNews] = useState(null);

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
        <StockDataCard
          data={data}
          setSettingsOpen={setSettingsOpen}
          setIsNewsOpen={setIsNewsOpen}
        />
      ) : (
        <LandingBody
          setSettingsOpen={setSettingsOpen}
          setTicker={setTicker}
          toSpin={toSpin}
          handleAnalysis={handleAnalysis}
        />
      )}

      {isNewsOpen && ticker && (
        <NewsPanel data={news} setIsNewsOpen={setIsNewsOpen} />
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
