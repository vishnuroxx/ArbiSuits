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
  DEFAULT_SETTINGS,
  getCompanyNews,
  getMe,
  getSettings,
  logout,
  saveSettings,
  validateTicker,
  type Settings,
} from "./api";
import Screener from "./components/Screener.tsx";
import Toast, { toast } from "./components/Toast.tsx";
import type { AnalyseResponse, AuthUser, NewsItem } from "./api";

function App() {
  const [data, setData] = useState<AnalyseResponse | null>(null);

  const [isSettingsOpen, setSettingsOpen] = useState(false);

  const [screenerOpen, setScreener] = useState(false);

  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const [ticker, setTicker] = useState("");

  const [toSpin, setSpinner] = useState(false);

  const [isNewsOpen, setIsNewsOpen] = useState(false);

  const [news, setNews] = useState<NewsItem[] | null>(null);

  const [screenerData, setScreenerData] = useState(null);

  const [user, setUser] = useState<AuthUser | null>(null);

  const [isLoginOpen, setLoginOpen] = useState(false);

  const [saving, setSaving] = useState(false);

  function handleAuthed(u: AuthUser) {
    setUser(u);
    getSettings().then(setSettings).catch(console.log);
  }

  useEffect(() => {
    getMe()
      .then(handleAuthed)
      .catch(() => setUser(null));
  }, []);

  async function handleSaveSettings() {
    try {
      setSaving(true);
      await saveSettings(settings);
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 401) setLoginOpen(true);
      else console.log(e);
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
    setUser(null);
    setSettings(DEFAULT_SETTINGS);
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

      const valid = /^[A-Z.\-]{1,10}$/.test(t) && (await validateTicker(t).catch(() => true));
      if (!valid) {
        if (t === latestTicker.current) toast(`"${t}" is not a recognised ticker`);
        return;
      }

      const value = await analyseTicker(t, settings);
      if (latestTicker.current && t !== latestTicker.current) return;

      setData(value);
      setScreener(false);
      setScreenerData(null);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) setLoginOpen(true);
      else if (axios.isAxiosError(error) && error.response?.data?.detail)
        toast(error.response.data.detail);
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
        setTicker={setTicker}
        showSearch={!!data && !screenerOpen}
        toSpin={toSpin}
        setSettingsOpen={setSettingsOpen}
        setIsNewsOpen={setIsNewsOpen}
        setScreener={setScreener}
        user={user}
        onLoginClick={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />
      <Toast />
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
        <LoginPanel setLoginOpen={setLoginOpen} onAuthed={handleAuthed} />
      )}

      {isSettingsOpen && (
        <SettingsPanel
          settings={settings}
          setSettings={setSettings}
          setSettingsOpen={setSettingsOpen}
          handleSaveSettings={handleSaveSettings}
          saving={saving}
        />
      )}
    </>
  );
}

export default App;
