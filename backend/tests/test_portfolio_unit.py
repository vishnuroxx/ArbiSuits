"""Unit tests for backend.portfolio.sources: Finnhub quote lookup behavior (no network)."""

import asyncio

import pytest

from backend.portfolio import sources


def test_fetch_finnhub_quote_raises_when_api_key_missing(monkeypatch):
    monkeypatch.delenv("FINNHUB_API_KEY", raising=False)
    with pytest.raises(RuntimeError):
        sources._finnhub_api_key()


def _fake_session(payload, status=200):
    class FakeResponse:
        def __init__(self):
            self.status = status
        async def json(self):
            return payload
        async def __aenter__(self):
            return self
        async def __aexit__(self, *args):
            return False

    class FakeSession:
        def get(self, *args, **kwargs):
            return FakeResponse()
        async def __aenter__(self):
            return self
        async def __aexit__(self, *args):
            return False

    return FakeSession()


def test_fetch_finnhub_quote_returns_none_when_price_is_zero(monkeypatch):
    """Finnhub returns c=0 for an unknown symbol — treat as no quote, not an error."""
    monkeypatch.setenv("FINNHUB_API_KEY", "test-key")
    monkeypatch.setattr(sources.aiohttp, "ClientSession", lambda: _fake_session({"c": 0}))

    price = asyncio.run(sources.fetch_finnhub_quote("UNKNOWN"))
    assert price is None


def test_fetch_finnhub_quote_returns_none_on_non_200(monkeypatch):
    monkeypatch.setenv("FINNHUB_API_KEY", "test-key")
    monkeypatch.setattr(sources.aiohttp, "ClientSession", lambda: _fake_session({}, status=500))

    price = asyncio.run(sources.fetch_finnhub_quote("AAPL"))
    assert price is None


def test_fetch_finnhub_quote_returns_price_on_success(monkeypatch):
    monkeypatch.setenv("FINNHUB_API_KEY", "test-key")
    monkeypatch.setattr(sources.aiohttp, "ClientSession", lambda: _fake_session({"c": 187.5}))

    price = asyncio.run(sources.fetch_finnhub_quote("AAPL"))
    assert price == 187.5
