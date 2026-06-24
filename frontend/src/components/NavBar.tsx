export default function NavBar({ goHome, ticker, setSettingsOpen, setIsNewsOpen, setScreener, user, onLoginClick, onLogout }: any) {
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
        <button
          className="screener-button"
          onClick={() => setScreener(true)}
        >
          Screener
        </button>
        <button
          className="news-button"
          onClick={() => setIsNewsOpen(true)}
          disabled={!ticker}
          title={!ticker ? "Analyse a ticker to see its news" : undefined}
        >
          Recent News
        </button>
        <button
          className="settings-button"
          onClick={() => setSettingsOpen(true)}
        >
          Configure Filters
        </button>
        {user ? (
          <>
            <span className="nav-user" title={user.email}>
              {user.username || user.email}
            </span>
            <button className="logout-button" onClick={onLogout}>
              Logout
            </button>
          </>
        ) : (
          <button className="login-button" onClick={onLoginClick}>
            Login
          </button>
        )}
      </div>
    </nav>
  );
}
