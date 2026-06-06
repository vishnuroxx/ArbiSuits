export default function NewsPanel({ data, setIsNewsOpen }: any) {
  return (
    <div className="news-panel">
      <div className="news-panel-header">
        <button onClick={() => setIsNewsOpen(false)}>✕</button>
      </div>
    </div>
  );
}
