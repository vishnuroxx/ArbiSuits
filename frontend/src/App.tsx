import "./App.css";
import "./components/NavBar.tsx";
import "./components/LandingBody.tsx";
import NavBar from "./components/NavBar.tsx";
import LandingBody from "./components/LandingBody.tsx";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import StockDataCard from "./components/StockDataCard.tsx";
import SettingsPanel from "./components/SettingsPanel.tsx";
import NewsPanel from "./components/Panels/NewsPanel.tsx";
import LoginPanel from "./components/Panels/LoginPanel.tsx";

import {
  analyseTicker,
  getCompanyNews,
  getMe,
  logout,
  type Settings,
} from "./api";
import Screener from "./components/Screener.tsx";
import type { AnalyseResponse, AuthUser, NewsItem } from "./api";

function App() {
  const [data, setData] = useState<AnalyseResponse | null>(null);

  const [isSettingsOpen, setSettingsOpen] = useState(false);

  const [screenerOpen, setScreener] = useState(false);

  const [settings, setSettings] = useState<Settings>({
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

  const [isNewsOpen, setIsNewsOpen] = useState(false);

  const [news, setNews] = useState<NewsItem[] | null>(null);

  const [screenerData, setScreenerData] = useState(null);

  const [user, setUser] = useState<AuthUser | null>(null);

  const [isLoginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    getMe()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  async function handleLogout() {
    await logout();
    setUser(null);
    goHome();
  }

  const latestTicker = useRef("");

  useEffect(() => {
    latestTicker.current = ticker;
    handleNews();
    handleAnalysis();
  }, [ticker]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [data, screenerOpen]);

  function goHome() {
    setScreener(false);
    setData(null);
    setTicker("");
    setIsNewsOpen(false);
    setSettingsOpen(false);
  }

  async function handleAnalysis() {
    if (!ticker) return;
    const t = ticker;
    try {
      setSpinner(true);
      const value = await analyseTicker(t, settings);
      if (latestTicker.current && t !== latestTicker.current) return;

      setData(value);
      setScreener(false);
      setScreenerData(null);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) setLoginOpen(true);
      else console.log(error);
    } finally {
      if (!latestTicker.current || t === latestTicker.current) setSpinner(false);
    }
  }

  /* News API Call */
  const [, setNewsSpinner] = useState(false);
  const days = 30;

  async function handleNews() {
    const t = ticker;
    try {
      setNewsSpinner(true);
      const items = await getCompanyNews(t, days);
      if (!latestTicker.current || t === latestTicker.current) setNews(items);
    } catch (error) {
      console.log(error);
    } finally {
      setNewsSpinner(false);
    }
  }

  return (
    <>
      <NavBar
        goHome={goHome}
        ticker={ticker}
        setSettingsOpen={setSettingsOpen}
        setIsNewsOpen={setIsNewsOpen}
        setScreener={setScreener}
        user={user}
        onLoginClick={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />
      {screenerOpen ? (
        <Screener
          setScreener={setScreener}
          setScreenerData={setScreenerData}
          screenerData={screenerData}
          toSpin={toSpin}
          ticker={ticker}
          setTicker={setTicker}
        />
      ) : data ? (
        <StockDataCard
          data={data}
          news={news}
          onSelect={(t: string) => setTicker(t)}
        />
      ) : (
        <LandingBody
          setSettingsOpen={setSettingsOpen}
          setTicker={setTicker}
          toSpin={toSpin}
        />
      )}

      {isNewsOpen && ticker && (
        <NewsPanel
          news={news}
          setIsNewsOpen={setIsNewsOpen}
          tempGetNews={handleNews}
        />
      )}

      {isLoginOpen && (
        <LoginPanel setLoginOpen={setLoginOpen} onAuthed={setUser} />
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
