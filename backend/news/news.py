import re
import time

import yfinance as yf

# Preferred shares (e.g. CMRE-PB) have no news of their own; it's filed under the
# common symbol. Strip the "-P<letter>" suffix so we fetch the company's news.
_PREFERRED_SUFFIX = re.compile(r"-P[A-Z]$")


def _normalise(raw: list) -> list:
    """Flatten yfinance's nested items to headline/source/url/image/datetime, drop junk.

    No date filtering: get_news already returns the most-recent articles, and thinly
    covered stocks (preferreds, small caps) only have older ones — a fixed day window
    would blank their news section entirely. The relative-time label conveys recency.
    """
    articles = []
    for item in raw:
        c = item.get("content") or {}
        headline = c.get("title")
        url = (c.get("clickThroughUrl") or {}).get("url") or (c.get("canonicalUrl") or {}).get("url")
        if not headline or not url:
            continue

        articles.append({
            "headline": headline,
            "source": (c.get("provider") or {}).get("displayName"),
            "url": url,
            "image": (c.get("thumbnail") or {}).get("originalUrl"),
            "datetime": c.get("pubDate"),
        })

    articles.sort(key=lambda a: a["datetime"] or "", reverse=True)
    return articles


class News:
    _cache: dict = {}
    _TTL = 3600

    @staticmethod
    def getNews(ticker: str, days: int):
        cached = News._cache.get((ticker, days))
        if cached and cached[0] > time.time():
            return cached[1]

        symbol = _PREFERRED_SUFFIX.sub("", ticker)
        try:
            raw = yf.Ticker(symbol).get_news(count=20, tab="news")
        except Exception:
            return []

        articles = _normalise(raw)
        News._cache[(ticker, days)] = (time.time() + News._TTL, articles)
        return articles
