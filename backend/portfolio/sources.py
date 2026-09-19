from __future__ import annotations

import asyncio
import os

import aiohttp
import yfinance as yf

FINNHUB_QUOTE_URL = "https://finnhub.io/api/v1/quote"


def _finnhub_api_key() -> str:
    key = os.getenv("FINNHUB_API_KEY")
    if not key:
        raise RuntimeError("FINNHUB_API_KEY is missing from .env")
    return key


async def fetch_spy_history(years: int = 10) -> dict:
    """Daily SPY close prices over a fixed trailing window, oldest first."""
    hist = await asyncio.to_thread(lambda: yf.Ticker("SPY").history(period=f"{years}y", interval="1d"))
    return {
        "dates": [d.strftime("%Y-%m-%d") for d in hist.index],
        "closes": [float(c) for c in hist["Close"]],
    }


async def fetch_finnhub_quote(ticker: str) -> float | None:
    """Live last price for a ticker, or None if Finnhub has no quote for it."""
    params = {"symbol": ticker.upper(), "token": _finnhub_api_key()}
    async with aiohttp.ClientSession() as session:
        async with session.get(FINNHUB_QUOTE_URL, params=params, timeout=aiohttp.ClientTimeout(total=10)) as resp:
            if resp.status != 200:
                return None
            data = await resp.json()
    price = data.get("c")
    return price if price else None
