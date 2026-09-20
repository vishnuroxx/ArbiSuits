"""Unit tests for start-date prices: choosing the start and latest close, fetching, and the route (no network)."""

import asyncio
import datetime as dt
import json

import pandas as pd
import pytest
from httpx import ASGITransport, AsyncClient

from backend.api import routes
from backend.main import app
from backend.portfolio import sources
from backend.portfolio.aggregate import MAX_START_GAP_DAYS, start_and_latest
from backend.portfolio.schemas import MAX_HOLDINGS
from backend.portfolio.sources import PriceHistoryError

ORIGIN = "http://localhost:5173"
TODAY = dt.datetime.now(dt.UTC).date()
EMPTY = pd.Series(dtype=float)


def _closes(prices: dict[str, float]) -> pd.Series:
    return pd.Series(prices, dtype=float)


# --- start_and_latest ---------------------------------------------------------------------------


def test_start_and_latest_uses_the_first_close_on_the_start_date_and_the_last_close_overall():
    since = _closes({"2024-03-18": 173.2, "2024-03-19": 175.0, "2026-09-18": 336.13})
    result = start_and_latest(since, EMPTY, dt.date(2024, 3, 18))
    assert result == {"startDate": "2024-03-18", "startPrice": 173.2, "latestDate": "2026-09-18", "latestPrice": 336.13}


def test_start_and_latest_uses_the_next_trading_day_when_the_start_date_is_a_weekend():
    since = _closes({"2024-03-18": 173.2, "2026-09-18": 336.13})
    result = start_and_latest(since, EMPTY, dt.date(2024, 3, 16))  # a Saturday
    assert result["startDate"] == "2024-03-18"
    assert result["startPrice"] == 173.2


def test_start_and_latest_accepts_a_first_close_exactly_at_the_gap_limit():
    on_date = dt.date(2024, 3, 1)
    first = (on_date + dt.timedelta(days=MAX_START_GAP_DAYS)).isoformat()
    result = start_and_latest(_closes({first: 50.0, "2026-09-18": 60.0}), EMPTY, on_date)
    assert result["startPrice"] == 50.0


def test_start_and_latest_has_no_start_price_when_the_ticker_did_not_trade_near_the_start_date():
    """A stock listed years after the start date must not borrow its IPO-day price as the start price."""
    on_date = dt.date(2018, 1, 2)
    since = _closes({"2020-06-01": 40.0, "2026-09-18": 60.0})
    result = start_and_latest(since, EMPTY, on_date)
    assert result["startDate"] is None
    assert result["startPrice"] is None
    assert result["latestPrice"] == 60.0


def test_start_and_latest_treats_the_start_price_as_the_latest_when_the_date_is_after_the_last_trading_day():
    recent = _closes({"2026-09-17": 330.0, "2026-09-18": 336.13})
    result = start_and_latest(EMPTY, recent, dt.date(2026, 9, 20))  # the Sunday after the last close
    assert result == {"startDate": "2026-09-18", "startPrice": 336.13, "latestDate": "2026-09-18", "latestPrice": 336.13}


def test_start_and_latest_returns_none_for_a_ticker_with_no_prices_at_all():
    assert start_and_latest(EMPTY, EMPTY, dt.date(2024, 3, 18)) is None


def test_start_and_latest_returns_plain_json_serializable_values():
    result = start_and_latest(_closes({"2024-03-18": 173.2}), EMPTY, dt.date(2024, 3, 18))
    assert json.loads(json.dumps(result)) == result


# --- fetch_start_prices -------------------------------------------------------------------------


def _fake_fetcher(by_ticker, calls=None):
    def fetch(ticker, on_date):
        if calls is not None:
            calls.append((ticker, on_date))
        result = by_ticker[ticker]
        if isinstance(result, Exception):
            raise result
        return result

    return fetch


APPLE = {"startDate": "2024-03-18", "startPrice": 173.2, "latestDate": "2026-09-18", "latestPrice": 336.13}


def test_fetch_start_prices_returns_each_ticker_and_keeps_none_for_an_invalid_one(monkeypatch):
    monkeypatch.setattr(sources, "_fetch_start_and_latest", _fake_fetcher({"AAPL": APPLE, "ZZZZ": None}))
    result = asyncio.run(sources.fetch_start_prices(["AAPL", "ZZZZ"], dt.date(2024, 3, 18)))
    assert result == {"AAPL": APPLE, "ZZZZ": None}


def test_fetch_start_prices_looks_each_distinct_ticker_up_once_with_the_start_date(monkeypatch):
    calls = []
    monkeypatch.setattr(sources, "_fetch_start_and_latest", _fake_fetcher({"AAPL": APPLE}, calls))
    result = asyncio.run(sources.fetch_start_prices(["aapl", "AAPL"], dt.date(2024, 3, 18)))
    assert calls == [("AAPL", dt.date(2024, 3, 18))]
    assert list(result) == ["AAPL"]


def test_fetch_start_prices_raises_when_yahoo_fails_for_a_ticker(monkeypatch):
    fake = _fake_fetcher({"AAPL": APPLE, "TSLA": RuntimeError("secret internal detail")})
    monkeypatch.setattr(sources, "_fetch_start_and_latest", fake)
    with pytest.raises(PriceHistoryError, match="TSLA") as caught:
        asyncio.run(sources.fetch_start_prices(["AAPL", "TSLA"], dt.date(2024, 3, 18)))
    assert "secret internal detail" not in str(caught.value)


# --- the route ----------------------------------------------------------------------------------


def _post_prices(monkeypatch, payload, fake_fetch=None, headers=None):
    async def default_fetch(tickers, on_date):
        return {ticker: APPLE for ticker in tickers}

    monkeypatch.setattr(routes, "fetch_start_prices", fake_fetch or default_fetch)

    async def call():
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            return await client.post(
                "/portfolio/prices", json=payload, headers=headers if headers is not None else {"Origin": ORIGIN}
            )

    return asyncio.run(call())


def _payload(date: dt.date | str = TODAY, tickers=("AAPL",)):
    return {"tickers": list(tickers), "date": date if isinstance(date, str) else date.isoformat()}


def test_prices_route_returns_the_prices_by_ticker(monkeypatch):
    response = _post_prices(monkeypatch, _payload(tickers=["AAPL", "TSLA"]))
    assert response.status_code == 200
    assert response.json() == {"prices": {"AAPL": APPLE, "TSLA": APPLE}}


def test_prices_route_passes_the_tickers_and_date_to_the_fetcher(monkeypatch):
    seen = {}

    async def fake(tickers, on_date):
        seen.update(tickers=list(tickers), on_date=on_date)
        return {}

    _post_prices(monkeypatch, _payload("2024-03-18", ["AAPL", "BRK-B"]), fake)
    assert seen == {"tickers": ["AAPL", "BRK-B"], "on_date": dt.date(2024, 3, 18)}


@pytest.mark.parametrize(
    "when",
    [TODAY, TODAY + dt.timedelta(days=1), TODAY.replace(year=TODAY.year - 10) if (TODAY.month, TODAY.day) != (2, 29) else TODAY.replace(year=TODAY.year - 10, day=28)],
    ids=["today", "tomorrow (a client ahead of UTC)", "ten years ago"],
)
def test_prices_route_accepts_dates_inside_the_window(monkeypatch, when):
    assert _post_prices(monkeypatch, _payload(when)).status_code == 200


@pytest.mark.parametrize(
    "payload",
    [
        {"date": TODAY.isoformat()},
        {"tickers": [], "date": TODAY.isoformat()},
        {"tickers": ["SOME THING"], "date": TODAY.isoformat()},
        {"tickers": "AAPL", "date": TODAY.isoformat()},
        {"tickers": [f"T{i}" for i in range(MAX_HOLDINGS + 1)], "date": TODAY.isoformat()},
        {"tickers": ["AAPL"]},
        {"tickers": ["AAPL"], "date": "not-a-date"},
        _payload(TODAY + dt.timedelta(days=2)),
        _payload(TODAY - dt.timedelta(days=366 * 10 + 30)),
        _payload("1999-01-04"),
    ],
    ids=[
        "no tickers field", "empty tickers", "bad ticker", "tickers not a list", "too many tickers", "no date",
        "unparseable date", "in the future", "more than ten years ago", "very old",
    ],
)
def test_prices_route_rejects_invalid_requests_before_calling_yahoo(monkeypatch, payload):
    called = []

    async def fake(tickers, on_date):
        called.append(True)
        return {}

    response = _post_prices(monkeypatch, payload, fake)
    assert response.status_code == 422
    assert not called


def test_prices_route_returns_502_when_yahoo_fails(monkeypatch):
    async def fake(tickers, on_date):
        raise PriceHistoryError("Yahoo failed for TSLA (RuntimeError)")

    response = _post_prices(monkeypatch, _payload(tickers=["TSLA"]), fake)
    assert response.status_code == 502
    assert response.json() == {"detail": "Couldn't load prices right now. Please try again."}
    assert "TSLA" not in response.text


def test_prices_route_rejects_a_request_from_an_unknown_origin(monkeypatch):
    response = _post_prices(monkeypatch, _payload(), headers={"Origin": "https://evil.example"})
    assert response.status_code == 403
