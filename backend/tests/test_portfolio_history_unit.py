"""Unit tests for portfolio history: combining price tables, zero-filling, fetching, and the route (no network)."""

import asyncio
import json

import pandas as pd
import pytest
from httpx import ASGITransport, AsyncClient

from backend.api import routes
from backend.main import app
from backend.portfolio import sources
from backend.portfolio.aggregate import combine_holdings, quantities_by_ticker
from backend.portfolio.schemas import MAX_HOLDINGS, Holding
from backend.portfolio.sources import PriceHistoryError

ORIGIN = "http://localhost:5173"


def _closes(prices: dict[str, float]) -> pd.Series:
    return pd.Series(prices, dtype=float)


EMPTY = pd.Series(dtype=float)


# --- combine_holdings ---------------------------------------------------------------------------


def test_combine_holdings_sums_close_times_quantity_across_tickers():
    closes = {
        "AAPL": _closes({"2026-01-02": 10, "2026-01-05": 11}),
        "TSLA": _closes({"2026-01-02": 20, "2026-01-05": 22}),
    }
    result = combine_holdings(closes, {"AAPL": 2, "TSLA": 1})
    assert result == {"dates": ["2026-01-02", "2026-01-05"], "closes": [40.0, 44.0]}


def test_combine_holdings_fills_an_invalid_ticker_with_zero():
    """A ticker with no data contributes nothing, and the valid ticker's value is untouched."""
    closes = {"AAPL": _closes({"2026-01-02": 10, "2026-01-05": 11}), "ZZZZ": EMPTY}
    result = combine_holdings(closes, {"AAPL": 2, "ZZZZ": 100})
    assert result["closes"] == [20.0, 22.0]


def test_combine_holdings_fills_the_days_before_a_ticker_existed_with_zero():
    closes = {
        "AAPL": _closes({"2026-01-02": 10, "2026-01-05": 11}),
        "NEWCO": _closes({"2026-01-05": 50}),
    }
    result = combine_holdings(closes, {"AAPL": 1, "NEWCO": 1})
    assert result["closes"] == [10.0, 61.0]


def test_combine_holdings_uses_the_union_of_dates_oldest_first():
    closes = {
        "AAPL": _closes({"2026-01-05": 11, "2026-01-02": 10}),
        "TSLA": _closes({"2026-01-06": 30, "2026-01-05": 22}),
    }
    result = combine_holdings(closes, {"AAPL": 1, "TSLA": 1})
    assert result["dates"] == ["2026-01-02", "2026-01-05", "2026-01-06"]
    assert result["closes"] == [10.0, 33.0, 30.0]


def test_combine_holdings_returns_empty_lists_when_no_ticker_has_data():
    result = combine_holdings({"ZZZZ": EMPTY, "QQQQ": EMPTY}, {"ZZZZ": 1, "QQQQ": 1})
    assert result == {"dates": [], "closes": []}


def test_combine_holdings_returns_plain_json_serializable_values():
    result = combine_holdings({"AAPL": _closes({"2026-01-02": 10})}, {"AAPL": 3})
    assert json.loads(json.dumps(result)) == {"dates": ["2026-01-02"], "closes": [30.0]}


def test_quantities_by_ticker_uppercases_and_sums_repeated_tickers():
    holdings = [Holding(ticker="aapl", quantity=2), Holding(ticker="AAPL", quantity=3), Holding(ticker="tsla", quantity=1)]
    assert quantities_by_ticker(holdings) == {"AAPL": 5.0, "TSLA": 1.0}


# --- fetch_portfolio_history --------------------------------------------------------------------


def _fake_fetcher(by_ticker, calls=None):
    def fetch(ticker, years):
        if calls is not None:
            calls.append((ticker, years))
        result = by_ticker[ticker]
        if isinstance(result, Exception):
            raise result
        return result

    return fetch


def test_fetch_portfolio_history_counts_a_ticker_with_no_data_as_zero(monkeypatch):
    fake = _fake_fetcher({"AAPL": _closes({"2026-01-02": 10, "2026-01-05": 11}), "ZZZZ": EMPTY})
    monkeypatch.setattr(sources, "_fetch_close_series", fake)

    holdings = [Holding(ticker="AAPL", quantity=2), Holding(ticker="ZZZZ", quantity=9)]
    result = asyncio.run(sources.fetch_portfolio_history(holdings))

    assert result == {"dates": ["2026-01-02", "2026-01-05"], "closes": [20.0, 22.0]}


def test_fetch_portfolio_history_raises_when_yahoo_fails_for_a_ticker(monkeypatch):
    """A failure is not 'no data'. Zero-filling it would draw, and the client would cache, a wrong chart."""
    fake = _fake_fetcher({"AAPL": _closes({"2026-01-02": 10}), "TSLA": RuntimeError("secret internal detail")})
    monkeypatch.setattr(sources, "_fetch_close_series", fake)

    holdings = [Holding(ticker="AAPL", quantity=1), Holding(ticker="TSLA", quantity=1)]
    with pytest.raises(PriceHistoryError, match="TSLA") as caught:
        asyncio.run(sources.fetch_portfolio_history(holdings))

    assert "RuntimeError" in str(caught.value)
    assert "secret internal detail" not in str(caught.value)


def test_fetch_portfolio_history_fetches_each_distinct_ticker_once(monkeypatch):
    calls = []
    fake = _fake_fetcher({"AAPL": _closes({"2026-01-02": 10})}, calls)
    monkeypatch.setattr(sources, "_fetch_close_series", fake)

    holdings = [Holding(ticker="AAPL", quantity=1), Holding(ticker="aapl", quantity=2)]
    result = asyncio.run(sources.fetch_portfolio_history(holdings, years=10))

    assert calls == [("AAPL", 10)]
    assert result["closes"] == [30.0]


# --- the route ----------------------------------------------------------------------------------


def _post_history(monkeypatch, payload, fake_fetch=None, headers=None):
    async def default_fetch(holdings):
        return {"dates": ["2026-01-02"], "closes": [10.0]}

    monkeypatch.setattr(routes, "fetch_portfolio_history", fake_fetch or default_fetch)

    async def call():
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            return await client.post(
                "/portfolio/history", json=payload, headers=headers if headers is not None else {"Origin": ORIGIN}
            )

    return asyncio.run(call())


def test_history_route_returns_the_combined_history(monkeypatch):
    response = _post_history(monkeypatch, {"holdings": [{"ticker": "AAPL", "quantity": 2}]})
    assert response.status_code == 200
    assert response.json() == {"dates": ["2026-01-02"], "closes": [10.0]}


def test_history_route_passes_the_validated_holdings_to_the_fetcher(monkeypatch):
    seen = []

    async def fake(holdings):
        seen.extend((h.ticker, h.quantity) for h in holdings)
        return {"dates": [], "closes": []}

    _post_history(monkeypatch, {"holdings": [{"ticker": "AAPL", "quantity": 2.5}, {"ticker": "BRK-B", "quantity": 1}]}, fake)
    assert seen == [("AAPL", 2.5), ("BRK-B", 1.0)]


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"holdings": []},
        {"holdings": [{"ticker": "AAPL"}]},
        {"holdings": [{"ticker": "SOME THING", "quantity": 1}]},
        {"holdings": [{"ticker": "AAPL", "quantity": 0}]},
        {"holdings": [{"ticker": "AAPL", "quantity": -3}]},
        {"holdings": [{"ticker": "AAPL", "quantity": "many"}]},
        {"holdings": [{"ticker": f"T{i}", "quantity": 1} for i in range(MAX_HOLDINGS + 1)]},
    ],
    ids=["no body fields", "empty list", "no quantity", "bad ticker", "zero quantity", "negative quantity", "text quantity", "too many"],
)
def test_history_route_rejects_invalid_requests_before_calling_yahoo(monkeypatch, payload):
    called = []

    async def fake(holdings):
        called.append(True)
        return {"dates": [], "closes": []}

    response = _post_history(monkeypatch, payload, fake)
    assert response.status_code == 422
    assert not called


def test_history_route_returns_502_when_yahoo_fails(monkeypatch):
    async def fake(holdings):
        raise PriceHistoryError("Yahoo failed for TSLA (RuntimeError)")

    response = _post_history(monkeypatch, {"holdings": [{"ticker": "TSLA", "quantity": 1}]}, fake)
    assert response.status_code == 502
    assert response.json() == {"detail": "Couldn't load price history right now. Please try again."}
    assert "TSLA" not in response.text


def test_history_route_rejects_a_request_from_an_unknown_origin(monkeypatch):
    response = _post_history(
        monkeypatch, {"holdings": [{"ticker": "AAPL", "quantity": 1}]}, headers={"Origin": "https://evil.example"}
    )
    assert response.status_code == 403
