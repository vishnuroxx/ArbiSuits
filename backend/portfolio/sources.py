from __future__ import annotations

import asyncio
import datetime as dt
import logging
import os
from collections.abc import Callable, Iterable
from typing import TypeVar

import aiohttp
import pandas as pd
import yfinance as yf

from .aggregate import combine_holdings, quantities_by_ticker, start_and_latest
from .schemas import Holding

logger = logging.getLogger(__name__)

FINNHUB_QUOTE_URL = "https://finnhub.io/api/v1/quote"
FINNHUB_TIMEOUT = aiohttp.ClientTimeout(total=10)
PRICE_HISTORY_CONCURRENCY = 8

T = TypeVar("T")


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


def _closes_from(history: pd.DataFrame) -> pd.Series:
    """Returns the closes in a Yahoo history table indexed by "YYYY-MM-DD", or an empty series if it has none."""
    if history.empty:
        return pd.Series(dtype=float)
    closes = history["Close"].dropna().astype(float)
    closes.index = closes.index.strftime("%Y-%m-%d")
    return closes[~closes.index.duplicated(keep="last")]


def _fetch_close_series(ticker: str, years: int) -> pd.Series:
    """Returns a ticker's daily closes over the trailing years, adjusted for splits and dividends."""
    return _closes_from(yf.Ticker(ticker).history(period=f"{years}y", interval="1d"))


def _fetch_raw_closes(ticker: str, **window: str) -> pd.Series:
    """Returns a ticker's daily closes as traded (adjusted for splits only) for a `start=` or `period=` window."""
    return _closes_from(yf.Ticker(ticker).history(interval="1d", auto_adjust=False, **window))


def _fetch_start_and_latest(ticker: str, on_date: dt.date) -> dict | None:
    """Returns a ticker's start-date and latest closes (see start_and_latest), or None if Yahoo has no data for it."""
    since = _fetch_raw_closes(ticker, start=on_date.isoformat())
    recent = _fetch_raw_closes(ticker, period="5d") if since.empty else pd.Series(dtype=float)
    return start_and_latest(since, recent, on_date)


async def _fetch_each(tickers: Iterable[str], fetch: Callable[[str], T]) -> dict[str, T]:
    """Runs a blocking per-ticker fetch in threads, a few at a time, and returns the results by ticker.

    Raises:
        PriceHistoryError: If the fetch fails for any ticker (network or rate limit). That is not the same
            as Yahoo having no data for it, which the fetch reports by returning an empty result.
    """
    gate = asyncio.Semaphore(PRICE_HISTORY_CONCURRENCY)

    async def fetch_one(ticker: str) -> tuple[str, T]:
        async with gate:
            try:
                return ticker, await asyncio.to_thread(fetch, ticker)
            except Exception as exc:  # yfinance raises many unrelated types; only the type is kept
                raise PriceHistoryError(f"Yahoo failed for {ticker} ({type(exc).__name__})") from None

    return dict(await asyncio.gather(*(fetch_one(ticker) for ticker in tickers)))


async def fetch_portfolio_history(holdings: Iterable[Holding], years: int = 10) -> dict:
    """Returns the daily total value of the holdings over a trailing window, oldest first.

    Each ticker's price history is pulled from Yahoo and the tables are combined into one (see
    combine_holdings). A ticker Yahoo has no data for is invalid and counts as zero.

    Raises:
        PriceHistoryError: If Yahoo fails for any ticker (network or rate limit). That is not the same as
            having no data, and counting it as zero would draw, and cache, a wrong chart.
    """
    quantities = quantities_by_ticker(holdings)
    closes_by_ticker = await _fetch_each(quantities, lambda ticker: _fetch_close_series(ticker, years))
    invalid = sorted(ticker for ticker, closes in closes_by_ticker.items() if closes.empty)
    if invalid:
        logger.warning("No price history for %s; counted as zero", ", ".join(invalid))
    return combine_holdings(closes_by_ticker, quantities)


async def fetch_start_prices(tickers: Iterable[str], on_date: dt.date) -> dict[str, dict | None]:
    """Returns each ticker's close on its first trading day on or after `on_date`, and its latest close.

    Prices are as traded (split-adjusted, not dividend-adjusted), so they compare with a live quote. A
    ticker Yahoo has no data for maps to None. See start_and_latest for the shape and the edge cases.

    Raises:
        PriceHistoryError: If Yahoo fails for any ticker (network or rate limit).
    """
    unique = sorted({ticker.upper() for ticker in tickers})
    prices = await _fetch_each(unique, lambda ticker: _fetch_start_and_latest(ticker, on_date))
    missing = sorted(ticker for ticker, price in prices.items() if price is None)
    if missing:
        logger.warning("No prices for %s; they will show no profit or loss", ", ".join(missing))
    return prices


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
