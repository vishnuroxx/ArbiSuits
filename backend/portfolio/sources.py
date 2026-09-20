from __future__ import annotations

import asyncio
import logging
import os
from collections.abc import Iterable

import aiohttp
import pandas as pd
import yfinance as yf

from .aggregate import combine_holdings, quantities_by_ticker
from .schemas import Holding

logger = logging.getLogger(__name__)

FINNHUB_QUOTE_URL = "https://finnhub.io/api/v1/quote"
FINNHUB_TIMEOUT = aiohttp.ClientTimeout(total=10)
PRICE_HISTORY_CONCURRENCY = 8


class QuoteProviderError(Exception):
    """Raised when the quote provider cannot answer, as opposed to not knowing a ticker."""


class PriceHistoryError(Exception):
    """Raised when price history cannot be fetched (network, rate limit), as opposed to a ticker having none."""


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


def _fetch_close_series(ticker: str, years: int) -> pd.Series:
    """Returns a ticker's daily closes indexed by "YYYY-MM-DD", or an empty series if Yahoo has no data for it."""
    history = yf.Ticker(ticker).history(period=f"{years}y", interval="1d")
    if history.empty:
        return pd.Series(dtype=float)
    closes = history["Close"].dropna().astype(float)
    closes.index = closes.index.strftime("%Y-%m-%d")
    return closes[~closes.index.duplicated(keep="last")]


async def fetch_portfolio_history(holdings: Iterable[Holding], years: int = 10) -> dict:
    """Returns the daily total value of the holdings over a trailing window, oldest first.

    Each ticker's price history is pulled from Yahoo and the tables are combined into one (see
    combine_holdings). A ticker Yahoo has no data for is invalid and counts as zero.

    Raises:
        PriceHistoryError: If Yahoo fails for any ticker (network or rate limit). That is not the same as
            having no data, and counting it as zero would draw, and cache, a wrong chart.
    """
    quantities = quantities_by_ticker(holdings)
    gate = asyncio.Semaphore(PRICE_HISTORY_CONCURRENCY)

    async def fetch_one(ticker: str) -> tuple[str, pd.Series]:
        async with gate:
            try:
                return ticker, await asyncio.to_thread(_fetch_close_series, ticker, years)
            except Exception as exc:  # yfinance raises many unrelated types; only the type is kept
                raise PriceHistoryError(f"Yahoo failed for {ticker} ({type(exc).__name__})") from None

    closes_by_ticker = dict(await asyncio.gather(*(fetch_one(ticker) for ticker in quantities)))
    invalid = sorted(ticker for ticker, closes in closes_by_ticker.items() if closes.empty)
    if invalid:
        logger.warning("No price history for %s; counted as zero", ", ".join(invalid))
    return combine_holdings(closes_by_ticker, quantities)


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
