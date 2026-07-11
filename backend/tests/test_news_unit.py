"""Unit test for News.getNews: preferred-ticker normalization (no network)."""

from backend.news import news as news_mod
from backend.news.news import News


def test_getnews_strips_preferred_suffix_to_common_symbol(monkeypatch):
    """A preferred ticker (CMRE-PB) queries the common symbol's news (CMRE)."""
    News._cache.clear()
    captured = {}

    class FakeClient:
        def query(self, ticker, startDate, endDate):
            captured["ticker"] = ticker
            return [{"headline": "x", "summary": "s", "source": "y", "url": "z"}]

    monkeypatch.setattr(news_mod, "NewsClient", FakeClient)

    News.getNews("CMRE-PB", 3)
    assert captured["ticker"] == "CMRE"
