export default function NewsCard({ news }: any) {
  return (
    <div className="news-card">
      <h2>{news["source"]}</h2>
      <h1>{news["headline"]}</h1>
      <div className="news-summary">
        <p>{news["summary"]}</p>
      </div>

      <span>Make card clikable using. url</span>
      <span>optional. use image</span>
    </div>
  );
}
