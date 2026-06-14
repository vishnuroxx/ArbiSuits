import "./App.css";
import "./components/NavBar.tsx";
import "./components/LandingBody.tsx";
import NavBar from "./components/NavBar.tsx";
import LandingBody from "./components/LandingBody.tsx";
import { useState } from "react";
import StockDataCard from "./components/StockDataCard.tsx";
import SettingsPanel from "./components/SettingsPanel.tsx";
import NewsPanel from "./components/Panels/NewsPanel.tsx";
import { STOCKS, mockNews } from "./mock_data";

function App() {
  const [data, setData] = useState(STOCKS["TSLA"]);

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

  const [news, setNews] = useState(mockNews);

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

  /* News API Call */
  const [newsSpinner, setNewsSpinner] = useState(false);
  const days = 3;

  async function handleNews() {
    try {
      setNewsSpinner(true);
      const response = await fetch("/companyNews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker, days }),
      });
      setNews(await response.json());
    } catch (error) {
      console.log(error);
    } finally {
      setSpinner(false);
    }
  }

  return (
    <>
      <NavBar setSettingsOpen={setSettingsOpen} setIsNewsOpen={setIsNewsOpen} />
      {data ? (
        <StockDataCard
          data={data}
          onSelect={(t: string) => {
            setData(STOCKS[t]);
            setTicker(t);
          }}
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
        <NewsPanel
          news={news}
          setIsNewsOpen={setIsNewsOpen}
          tempGetNews={handleNews}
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
