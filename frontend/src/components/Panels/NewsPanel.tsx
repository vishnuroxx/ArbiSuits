import NewsCard from "../news/NewsCard";

export default function NewsPanel({ news, setIsNewsOpen, tempGetNews }: any) {
  return (
    <div className="news-panel">
      <div className="news-panel-header">
        <button onClick={() => setIsNewsOpen(false)}>✕</button>
      </div>
      <section className="news-article-section">
        {!news ? (
          <button onClick={() => tempGetNews()}>Get News</button>
        ) : (
          news.map((newsArticle: any, index: Number) => (
            <NewsCard key={index} news={newsArticle} />
          ))
        )}
      </section>
    </div>
  );
}
