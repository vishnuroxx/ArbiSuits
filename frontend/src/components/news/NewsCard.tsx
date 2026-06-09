export default function NewsCard({ news }: any) {
  return (
    <div className="news-card">
      <h2>{news["source"]}</h2>
      <h1>{news["headline"]}</h1>
      <p>{news["summary"]}</p>
      <span>Make card clikable using. url</span>
      <span>optional. use image</span>
    </div>
  );
}
