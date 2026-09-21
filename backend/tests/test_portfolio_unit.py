"""Unit tests for backend.portfolio.sources and the quote route: an unknown ticker is not a provider failure (no network)."""

import asyncio

import aiohttp
import pytest
from httpx import ASGITransport, AsyncClient

from backend.api import routes
from backend.main import app
from backend.portfolio import sources
from backend.portfolio.sources import QuoteProviderError

ORIGIN = "http://localhost:5173"


def test_finnhub_api_key_returns_none_when_missing(monkeypatch):
    monkeypatch.delenv("FINNHUB_API_KEY", raising=False)
    assert sources._finnhub_api_key() is None


def _fake_session(payload=None, status=200, get_error=None, json_error=None):
    class FakeResponse:
        def __init__(self):
            self.status = status
        async def json(self):
            if json_error:
                raise json_error
            return payload
        async def __aenter__(self):
            return self
        async def __aexit__(self, *args):
            return False

    class FakeSession:
        def get(self, *args, **kwargs):
            if get_error:
                raise get_error
            return FakeResponse()
        async def __aenter__(self):
            return self
        async def __aexit__(self, *args):
            return False

    return FakeSession()


def _quote(monkeypatch, session):
    monkeypatch.setenv("FINNHUB_API_KEY", "test-key")
    monkeypatch.setattr(sources.aiohttp, "ClientSession", lambda: session)
    return asyncio.run(sources.fetch_finnhub_quote("AAPL"))


def test_fetch_finnhub_quote_raises_when_api_key_missing(monkeypatch):
    """A missing key is a server misconfiguration, so it must not be mistaken for an unknown ticker."""
    monkeypatch.delenv("FINNHUB_API_KEY", raising=False)
    with pytest.raises(QuoteProviderError):
        asyncio.run(sources.fetch_finnhub_quote("AAPL"))


def test_fetch_finnhub_quote_returns_none_when_price_is_zero(monkeypatch):
    """Finnhub returns c=0 for an unknown symbol, which is 'no such ticker', not an error."""
    assert _quote(monkeypatch, _fake_session({"c": 0})) is None


def test_fetch_finnhub_quote_returns_price_on_success(monkeypatch):
    assert _quote(monkeypatch, _fake_session({"c": 187.5})) == 187.5


@pytest.mark.parametrize("status", [401, 403, 429, 500, 503])
def test_fetch_finnhub_quote_raises_on_non_200(monkeypatch, status):
    """A rejected key, rate limit, or outage is a provider failure, not an unknown ticker."""
    with pytest.raises(QuoteProviderError, match=str(status)):
        _quote(monkeypatch, _fake_session({"error": "Invalid API key."}, status=status))


@pytest.mark.parametrize(
    "session",
    [
        _fake_session(get_error=aiohttp.ClientConnectionError()),
        _fake_session(get_error=asyncio.TimeoutError()),
        _fake_session(json_error=ValueError("not json")),
        _fake_session(payload=["unexpected", "list"]),
    ],
    ids=["connection error", "timeout", "unreadable body", "unexpected shape"],
)
def test_fetch_finnhub_quote_raises_when_the_request_fails(monkeypatch, session):
    with pytest.raises(QuoteProviderError):
        _quote(monkeypatch, session)


def test_provider_error_message_never_contains_the_api_key(monkeypatch):
    """Errors are logged, and aiohttp messages can embed the request URL, so the key must not leak."""
    error = aiohttp.ClientConnectionError("cannot connect to https://finnhub.io/api/v1/quote?token=test-key")
    with pytest.raises(QuoteProviderError) as caught:
        _quote(monkeypatch, _fake_session(get_error=error))
    assert "test-key" not in str(caught.value)
    assert caught.value.__cause__ is None


def _get_quote_route(monkeypatch, fake_fetch, headers=None):
    monkeypatch.setattr(routes, "fetch_finnhub_quote", fake_fetch)

    async def call():
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
            return await client.get("/portfolio/quote/AAPL", headers=headers if headers is not None else {"Origin": ORIGIN})

    return asyncio.run(call())


def test_quote_route_returns_the_price(monkeypatch):
    async def fake(ticker):
        return 187.5

    response = _get_quote_route(monkeypatch, fake)
    assert response.status_code == 200
    assert response.json() == {"price": 187.5}


def test_quote_route_returns_null_price_for_an_unknown_ticker(monkeypatch):
    async def fake(ticker):
        return None

    response = _get_quote_route(monkeypatch, fake)
    assert response.status_code == 200
    assert response.json() == {"price": None}


def test_quote_route_returns_502_when_the_provider_fails(monkeypatch):
    async def fake(ticker):
        raise QuoteProviderError("Finnhub answered HTTP 401")

    response = _get_quote_route(monkeypatch, fake)
    assert response.status_code == 502
    assert response.json() == {"detail": "Couldn't check the price right now. Please try again."}
    assert "401" not in response.text


def test_quote_route_rejects_a_request_from_an_unknown_origin(monkeypatch):
    async def fake(ticker):
        return 187.5

    response = _get_quote_route(monkeypatch, fake, headers={"Origin": "https://evil.example"})
    assert response.status_code == 403


def test_quote_route_rejects_a_request_with_no_origin_header(monkeypatch):
    async def fake(ticker):
        return 187.5

    response = _get_quote_route(monkeypatch, fake, headers={})
    assert response.status_code == 403
