"""Unit tests for News.getNews: symbol normalization + yfinance payload shaping (no network)."""

from datetime import datetime, timedelta, timezone

from backend.news import news as news_mod
from backend.news.news import News


def _content(title="Headline", *, url="https://ex.com/a", published=None, provider="Reuters", image="https://ex.com/i.jpg"):
    """Build one yfinance-shaped news item (nested under `content`)."""
    return {"content": {
        "title": title,
        "provider": {"displayName": provider},
        "canonicalUrl": {"url": url},
        "thumbnail": {"originalUrl": image},
        "pubDate": published or datetime.now(timezone.utc).isoformat(),
    }}


def _fake_yf(monkeypatch, items, capture=None):
    """Point news_mod.yf.Ticker at a fake returning `items`; record the symbol it was built with."""
    class FakeTicker:
        def __init__(self, symbol):
            if capture is not None:
                capture["symbol"] = symbol

        def get_news(self, count, tab):
            return items

    monkeypatch.setattr(news_mod.yf, "Ticker", FakeTicker)
    News._cache.clear()


def test_getnews_strips_preferred_suffix_to_common_symbol(monkeypatch):
    """A preferred ticker (CMRE-PB) queries the common symbol's news (CMRE)."""
    captured = {}
    _fake_yf(monkeypatch, [_content()], captured)

    News.getNews("CMRE-PB", 3)
    assert captured["symbol"] == "CMRE"


def test_getnews_normalises_nested_payload_to_flat_fields(monkeypatch):
    """A nested yfinance item flattens to the five card fields."""
    _fake_yf(monkeypatch, [_content(title="Big quarter", url="https://ex.com/q", provider="Barron's")])

    article = News.getNews("AAPL", 30)[0]
    assert article == {
        "headline": "Big quarter",
        "source": "Barron's",
        "url": "https://ex.com/q",
        "image": "https://ex.com/i.jpg",
        "datetime": article["datetime"],
    }


def test_getnews_drops_items_without_title_or_url(monkeypatch):
    """Items missing a title or a url are filtered out."""
    good = _content(title="Keep me")
    no_title = _content(title=None)
    no_url = {"content": {"title": "No link", "canonicalUrl": {}}}
    _fake_yf(monkeypatch, [good, no_title, no_url])

    articles = News.getNews("AAPL", 30)
    assert [a["headline"] for a in articles] == ["Keep me"]


def test_getnews_keeps_older_articles_newest_first(monkeypatch):
    """Older articles are kept (no date window), and results are ordered newest first."""
    old = _content(title="Ancient", published=(datetime.now(timezone.utc) - timedelta(days=120)).isoformat())
    fresh = _content(title="Fresh")
    _fake_yf(monkeypatch, [old, fresh])  # supplied oldest-first on purpose

    assert [a["headline"] for a in News.getNews("AAPL", 30)] == ["Fresh", "Ancient"]


def test_getnews_returns_empty_on_provider_error(monkeypatch):
    """A provider failure yields an empty list, never an exception (and isn't cached)."""
    class BrokenTicker:
        def __init__(self, symbol):
            pass

        def get_news(self, count, tab):
            raise RuntimeError("Yahoo down")

    monkeypatch.setattr(news_mod.yf, "Ticker", BrokenTicker)
    News._cache.clear()

    assert News.getNews("AAPL", 30) == []
    assert ("AAPL", 30) not in News._cache
