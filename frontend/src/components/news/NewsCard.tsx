import { formatRelativeTime } from "../../utils/format";

export default function NewsCard({ news }: any) {
  return (
    <div className={news["image"] ? "news-card" : "news-card news-card--text"}>
      {news["image"] && (
        <img className="news-image" src={news["image"]} alt="" loading="lazy" />
      )}
      <h1>{news["headline"]}</h1>
      <div className="news-meta">
        {news["source"]}
        {news["source"] && news["datetime"] && " · "}
        {news["datetime"] && formatRelativeTime(news["datetime"])}
      </div>
    </div>
  );
}
