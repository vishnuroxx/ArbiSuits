import { useState } from "react";

export default function NavBar({ goHome, ticker, setTicker, showSearch, toSpin, setSettingsOpen, setIsNewsOpen, setScreener, user, onLoginClick, onLogout, onFeedbackClick }: any) {
  const [value, setValue] = useState("");

  function submitSearch() {
    const v = value.trim();
    if (v && v !== ticker) setTicker(v);
    setValue("");
  }

  return (
    <nav className="nav">
      <div
        className="project-name"
        onClick={goHome}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && goHome()}
      >
        ArbiSuits
      </div>
      <div className="nav-actions">
        {showSearch && (
          <form className="nav-search" onSubmit={(e) => { e.preventDefault(); submitSearch(); }}>
            <input
              placeholder="Analyse ticker..."
              value={value}
              onChange={(e) => setValue(e.target.value.toUpperCase())}
              disabled={toSpin}
            />
            <button type="submit" disabled={toSpin}>
              {toSpin ? <span className="spinner" /> : "Analyse"}
            </button>
          </form>
        )}
        <button className="feedback-button btn-secondary" onClick={onFeedbackClick}>
          Feedback
        </button>
        {false && (
          <button
            className="screener-button"
            onClick={() => setScreener(true)}
          >
            Screener
          </button>
        )}
        {false && (
          <button
            className="news-button"
            onClick={() => setIsNewsOpen(true)}
            disabled={!ticker}
            title={!ticker ? "Analyse a ticker to see its news" : undefined}
          >
            Recent News
          </button>
        )}
        {false && (
          <button
            className="settings-button"
            onClick={() => setSettingsOpen(true)}
          >
            Configure Filters
          </button>
        )}
        {user
          ? false && (
              <button className="logout-button" onClick={onLogout}>
                Logout
              </button>
            )
          : false && (
              <button className="login-button" onClick={onLoginClick}>
                Login
              </button>
            )}
      </div>
    </nav>
  );
}
