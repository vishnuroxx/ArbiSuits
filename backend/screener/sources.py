from __future__ import annotations

import asyncio
import aiohttp
from functools import partial
import re
from typing import Any
import yfinance as yf

from ..models.screenerModels import EventRecord, PriceSignal, ScreenerConfig
from .screener_helper import (
    SecThrottle,
    distress_rank,
    event_record,
    html_to_text,
    normalize_symbol,
    price_signal,
    sec_company_symbols,
    ticker_frame,
    yahoo_news_fields,
)


SEC_COMPANIES = "https://www.sec.gov/files/company_tickers_exchange.json"
SEC_SUBMISSIONS = "https://data.sec.gov/submissions/CIK{cik}.json"
SEC_ARCHIVE = "https://www.sec.gov/Archives/edgar/data/{cik}/{accession}/{doc}"
YAHOO_SCREENER = "https://query1.finance.yahoo.com/v1/finance/screener/predefined/saved"
WEB_HEADERS = {
    "User-Agent": "ArbiSuits/0.1 research-screener",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


async def discover_universe(
    session: aiohttp.ClientSession,
    config: ScreenerConfig,
    sec_headers: dict[str, str],
    throttle: SecThrottle,
) -> dict[str, str]:
    """Discover eligible tickers from Yahoo screeners that also map to SEC CIKs."""
    await throttle.wait()
    # Fetch the SEC company ticker list.
    try:
        async with session.get(SEC_COMPANIES, headers=sec_headers) as response:
            response.raise_for_status()
            payload = await response.json()
    except (aiohttp.ClientError, asyncio.TimeoutError, KeyError, ValueError) as error:
        print(f"WARNING: SEC company ticker fetch failed: {error}")
        return {}

    # Create SEC CIK to ticker symbol mapping.
    cik_by_symbol = sec_company_symbols(payload, config.universe_exchanges)
    symbols = []
    # For each predefined yahoo screeners, extracts ticker symbols from it.
    for screen_id in config.yahoo_predefined_screeners:
        symbols.extend(await yahoo_screener_symbols(session, screen_id, config.yahoo_screener_count))

    # For each ticker symbol from Yahoo, keep if it only exist SEC CIK mapping.
    discovered = {symbol: cik_by_symbol[symbol] for symbol in dict.fromkeys(symbols) if symbol in cik_by_symbol}
    return dict(list(discovered.items())[: config.max_universe_size])


async def screen_prices(tickers: list[str], config: ScreenerConfig) -> dict[str, PriceSignal]:
    """Fetch one year of price history and retain the most distressed tickers."""
    if not tickers:
        return {}

    download = partial(
        yf.download,
        " ".join(tickers),
        period="2y", # Download 1 year of historical price data.
        interval="1d", # Use daily data.
        auto_adjust=False, # Do not auto-adjust prices for dividends/splits.
        progress=False,
        threads=True, # Use multiple threads to download faster.
        group_by="ticker",
    )
    try:
        # Send yf.download into a separate thread to prevent blocking the event loop.
        history = await asyncio.wait_for(asyncio.to_thread(download), timeout=config.price_timeout_seconds)
    except Exception as error:
        print(f"WARNING: price signal fetch failed: {error}")
        return {ticker: PriceSignal(ticker=ticker) for ticker in tickers}

    # For each ticker, extract the ticker's price table and calculate price signals.
    signals = {ticker: price_signal(ticker, ticker_frame(history, ticker)) for ticker in tickers}

    # Apply price screening rules for all tickers.
    rules = config.price_screen
    for signal in signals.values():
        distance = signal.distance_from_52w_low
        drawdown_30d = signal.drawdown_30d
        drawdown_5d = signal.drawdown_5d
        signal.passes_price_screen = any(
            (
                distance is not None and distance <= rules.max_distance_from_52w_low,
                drawdown_30d is not None and drawdown_30d <= -rules.min_30d_drawdown,
                drawdown_5d is not None and drawdown_5d <= -rules.min_5d_drawdown,
            )
        )

    # Sort tickers based on distress score.
    ranked = sorted(signals.values(), key=distress_rank, reverse=True)
    if config.max_screened_targets:
        ranked = ranked[: config.max_screened_targets]
    return {signal.ticker: signal for signal in ranked}


async def fetch_event_records(
    session: aiohttp.ClientSession,
    targets: dict[str, str],
    config: ScreenerConfig,
    sec_headers: dict[str, str],
    throttle: SecThrottle,
    keyword_re: re.Pattern[str],
) -> tuple[list[EventRecord], list[EventRecord]]:
    """Fetch SEC and news event records for screened targets in parallel."""
    if not targets:
        return [], []

    sec_batches, news_batches = await asyncio.gather(
        asyncio.gather(
            *(sec_records(session, ticker, cik, config, sec_headers, throttle, keyword_re) for ticker, cik in targets.items())
        ),
        asyncio.gather(*(news_records(session, ticker, config, keyword_re) for ticker in targets)),
    )
    return [record for batch in sec_batches for record in batch], [record for batch in news_batches for record in batch]


async def yahoo_screener_symbols(session: aiohttp.ClientSession, screen_id: str, count: int) -> list[str]:
    """Fetch ticker symbols from a predefined Yahoo screener."""
    try:
        async with session.get(YAHOO_SCREENER, headers=WEB_HEADERS, params={"scrIds": screen_id, "count": count}) as response:
            response.raise_for_status()
            quotes = (await response.json())["finance"]["result"][0].get("quotes", [])
    except (aiohttp.ClientError, asyncio.TimeoutError, KeyError, IndexError, ValueError) as error:
        print(f"WARNING: Yahoo screener failed for {screen_id}: {error}")
        return []
    return [normalize_symbol(quote.get("symbol")) for quote in quotes]


async def sec_records(
    session: aiohttp.ClientSession,
    ticker: str,
    cik: str,
    config: ScreenerConfig,
    sec_headers: dict[str, str],
    throttle: SecThrottle,
    keyword_re: re.Pattern[str],
) -> list[EventRecord]:
    """Fetch recent SEC filings for one ticker and keep keyword-matched records."""
    await throttle.wait()
    try:
        async with session.get(SEC_SUBMISSIONS.format(cik=cik), headers=sec_headers) as response:
            response.raise_for_status()
            recent = (await response.json())["filings"]["recent"]
    except (aiohttp.ClientError, asyncio.TimeoutError, KeyError, ValueError) as error:
        print(f"WARNING: SEC fetch failed for {ticker}: {error}")
        return []

    records, scanned = [], 0
    sec_forms = set(config.sec_forms)
    # Combine 3 SEC lists into row tuples.
    rows = zip(recent.get("form", []), recent.get("accessionNumber", []), recent.get("primaryDocument", []))
    for form, accession, document in rows:
        if form not in sec_forms:
            continue
        scanned += 1
        if scanned > config.sec_recent_filing_scan_limit:
            break

        # Build SEC filing document URL.
        url = SEC_ARCHIVE.format(cik=int(cik), accession=accession.replace("-", ""), doc=document)
        await throttle.wait()
        title, text = await page_text(session, url, sec_headers, config.article_timeout_seconds)
        if keyword_re.search(f"{title or ''} {text}"):
            records.append(event_record(ticker, "sec", title or f"{ticker} {form}", text, keyword_re))
        if len(records) >= config.sec_filing_limit_per_ticker:
            break
    return records


async def news_records(
    session: aiohttp.ClientSession,
    ticker: str,
    config: ScreenerConfig,
    keyword_re: re.Pattern[str],
) -> list[EventRecord]:
    """Fetch Yahoo Finance news for one ticker and keep keyword-matched articles."""
    try:
        raw_news = await asyncio.wait_for(
            asyncio.to_thread(load_yahoo_news, ticker, config.news_limit_per_ticker),
            timeout=config.http_timeout_seconds,
        )
    except Exception as error:
        print(f"WARNING: Yahoo Finance failed for {ticker}: {error}")
        return []

    records, seen = [], set()
    for item in raw_news:
        title, summary, url = yahoo_news_fields(item)
        if not url or url in seen:
            continue

        headline = f"{title or ''} {summary}"
        # Filter away news that do not match our set of keywords.
        if not keyword_re.search(headline):
            continue
        seen.add(url)
        article_title, text = await page_text(session, url, WEB_HEADERS, config.article_timeout_seconds)
        # If text extraction failed, fallback to Yahoo summary.
        text = text or summary
        # If there is a keyword match in both title and text, record it.
        if keyword_re.search(f"{article_title or title or ''} {text}"):
            records.append(event_record(ticker, "yahoo_finance", title or article_title or ticker, text, keyword_re))
    return records


def load_yahoo_news(ticker: str, limit: int) -> list[dict[str, Any]]:
    """Load Yahoo Finance news through yfinance with a compatibility fallback."""
    stock = yf.Ticker(ticker)
    try:
        return stock.get_news(count=limit, tab="all") or []
    except Exception:
        return stock.news or []


async def page_text(
    session: aiohttp.ClientSession,
    url: str,
    headers: dict[str, str],
    timeout_seconds: int,
) -> tuple[str | None, str]:
    """Fetch a web page and return extracted title and text."""
    try:
        async with session.get(url, headers=headers, timeout=aiohttp.ClientTimeout(total=timeout_seconds)) as response:
            if response.status in {401, 403}:
                return None, ""
            response.raise_for_status()
            return html_to_text(await response.text(errors="ignore"))
    except (aiohttp.ClientError, asyncio.TimeoutError):
        return None, ""
