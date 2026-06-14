export default function NavBar({ setSettingsOpen, setIsNewsOpen }: any) {
  return (
    <nav className="nav">
      <div className="project-name">ArbiSuits</div>
      <div className="nav-actions">
        <button className="news-button" onClick={() => setIsNewsOpen(true)}>
          Recent News
        </button>
        <button
          className="settings-button"
          onClick={() => setSettingsOpen(true)}
        >
          Configure Filters
        </button>
      </div>
    </nav>
  );
}
