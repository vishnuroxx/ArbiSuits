from __future__ import annotations

import asyncio
import logging
import os

import aiohttp
import yfinance as yf

logger = logging.getLogger(__name__)

FINNHUB_QUOTE_URL = "https://finnhub.io/api/v1/quote"
FINNHUB_TIMEOUT = aiohttp.ClientTimeout(total=10)


class QuoteProviderError(Exception):
    """Raised when the quote provider cannot answer, as opposed to not knowing a ticker."""


def _finnhub_api_key() -> str | None:
    key = os.getenv("FINNHUB_API_KEY")
    if not key:
        logger.warning("FINNHUB_API_KEY is missing from .env — live quotes are disabled")
    return key


async def fetch_spy_history(years: int = 10) -> dict:
    """Daily SPY close prices over a fixed trailing window, oldest first."""
    hist = await asyncio.to_thread(lambda: yf.Ticker("SPY").history(period=f"{years}y", interval="1d"))
    return {
        "dates": [d.strftime("%Y-%m-%d") for d in hist.index],
        "closes": [float(c) for c in hist["Close"]],
    }


async def fetch_finnhub_quote(ticker: str) -> float | None:
    """Returns the live last price for a ticker, or None if Finnhub has no quote for it.

    None means Finnhub does not know the ticker (it answers with a price of 0). A provider failure is
    different and raises, so callers can tell "no such ticker" apart from "could not check".

    Raises:
        QuoteProviderError: If the API key is missing or rejected, the rate limit is hit, or the request
            fails or returns something unreadable.
    """
    api_key = _finnhub_api_key()
    if not api_key:
        raise QuoteProviderError("FINNHUB_API_KEY is not set")
    payload = await _request_finnhub_quote(ticker.upper(), api_key)
    price = payload.get("c")
    return price if price else None


async def _request_finnhub_quote(symbol: str, api_key: str) -> dict:
    """Returns Finnhub's quote payload, or raises QuoteProviderError on any HTTP or transport failure."""
    params = {"symbol": symbol, "token": api_key}
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(FINNHUB_QUOTE_URL, params=params, timeout=FINNHUB_TIMEOUT) as resp:
                if resp.status != 200:
                    raise QuoteProviderError(f"Finnhub answered HTTP {resp.status}")
                payload = await resp.json()
    except (aiohttp.ClientError, asyncio.TimeoutError, ValueError) as exc:
        # Keep only the exception type: aiohttp messages can include the request URL, which holds the API key.
        raise QuoteProviderError(f"Finnhub request failed ({type(exc).__name__})") from None
    if not isinstance(payload, dict):
        raise QuoteProviderError("Finnhub returned an unexpected response")
    return payload
