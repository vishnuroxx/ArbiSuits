import NewsCard from "../news/NewsCard";
import { useRef, useEffect } from "react";

export default function NewsPanel({ news, setIsNewsOpen, tempGetNews }: any) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = (e: WheelEvent) => {
      e.preventDefault();
      container.scrollLeft += e.deltaY;
    };

    container.addEventListener("wheel", handleScroll, { passive: false });

    return () => container.removeEventListener("wheel", handleScroll);
  }, []);
  return (
    <div className="news-overlay" onClick={() => setIsNewsOpen(false)}>
      <div className="news-panel" onClick={(e) => e.stopPropagation()}>
        <div className="news-panel-header">
          <h2>Recent News</h2>
          <button className="news-close" onClick={() => setIsNewsOpen(false)}>
            ✕
          </button>
        </div>
        <section ref={containerRef} className="news-article-section">
          {!news ? (
            <button onClick={() => tempGetNews()}>Get News</button>
          ) : (
            news.map((newsArticle: any, index: number) => (
              <a
                key={index}
                target="_blank"
                href={newsArticle["url"]}
                rel="noopener noreferrer"
              >
                <NewsCard news={newsArticle} />
              </a>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
