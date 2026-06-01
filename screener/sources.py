from __future__ import annotations

import asyncio
from functools import partial
import re
from typing import Any

import aiohttp
import yfinance as yf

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
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


async def discover_universe(
    session: aiohttp.ClientSession,
    config: dict[str, Any],
    sec_headers: dict[str, str],
    throttle: SecThrottle,
) -> dict[str, str]:
    await throttle.wait()
    try:
        async with session.get(SEC_COMPANIES, headers=sec_headers) as response:
            response.raise_for_status()
            payload = await response.json()
    except (aiohttp.ClientError, asyncio.TimeoutError, KeyError, ValueError) as error:
        print(f"WARNING: SEC company ticker fetch failed: {error}")
        return {}

    cik_by_symbol = sec_company_symbols(payload, config["universe_exchanges"])
    symbols = []
    for screen_id in config["yahoo_predefined_screeners"]:
        symbols.extend(await yahoo_screener_symbols(session, screen_id, config["yahoo_screener_count"]))

    discovered = {symbol: cik_by_symbol[symbol] for symbol in dict.fromkeys(symbols) if symbol in cik_by_symbol}
    return dict(list(discovered.items())[: config["max_universe_size"]])


async def screen_prices(tickers: list[str], config: dict[str, Any]) -> dict[str, dict[str, Any]]:
    if not tickers:
        return {}

    download = partial(
        yf.download,
        " ".join(tickers),
        period="1y",
        interval="1d",
        auto_adjust=False,
        progress=False,
        threads=True,
        group_by="ticker",
    )
    try:
        history = await asyncio.wait_for(asyncio.to_thread(download), timeout=config["price_timeout_seconds"])
    except Exception as error:
        print(f"WARNING: price signal fetch failed: {error}")
        return {ticker: {"ticker": ticker, "passes_price_screen": False} for ticker in tickers}

    signals = {ticker: price_signal(ticker, ticker_frame(history, ticker)) for ticker in tickers}
    rules = config["price_screen"]
    for signal in signals.values():
        signal["passes_price_screen"] = any(
            (
                signal.get("distance_from_52w_low") is not None
                and signal["distance_from_52w_low"] <= rules["max_distance_from_52w_low"],
                signal.get("drawdown_30d") is not None and signal["drawdown_30d"] <= -rules["min_30d_drawdown"],
                signal.get("drawdown_5d") is not None and signal["drawdown_5d"] <= -rules["min_5d_drawdown"],
            )
        )

    ranked = sorted(signals.values(), key=distress_rank, reverse=True)
    if config["max_screened_targets"]:
        ranked = ranked[: config["max_screened_targets"]]
    return {signal["ticker"]: signal for signal in ranked}


async def fetch_event_records(
    session: aiohttp.ClientSession,
    targets: dict[str, str],
    config: dict[str, Any],
    sec_headers: dict[str, str],
    throttle: SecThrottle,
    keyword_re: re.Pattern[str],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    sec_batches, news_batches = await asyncio.gather(
        asyncio.gather(
            *(sec_records(session, ticker, cik, config, sec_headers, throttle, keyword_re) for ticker, cik in targets.items())
        ),
        asyncio.gather(*(news_records(session, ticker, config, keyword_re) for ticker in targets)),
    )
    return [record for batch in sec_batches for record in batch], [record for batch in news_batches for record in batch]


async def yahoo_screener_symbols(session: aiohttp.ClientSession, screen_id: str, count: int) -> list[str]:
    try:
        async with session.get(YAHOO_SCREENER, headers=HEADERS, params={"scrIds": screen_id, "count": count}) as response:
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
    config: dict[str, Any],
    sec_headers: dict[str, str],
    throttle: SecThrottle,
    keyword_re: re.Pattern[str],
) -> list[dict[str, Any]]:
    await throttle.wait()
    try:
        async with session.get(SEC_SUBMISSIONS.format(cik=cik), headers=sec_headers) as response:
            response.raise_for_status()
            recent = (await response.json())["filings"]["recent"]
    except (aiohttp.ClientError, asyncio.TimeoutError, KeyError, ValueError) as error:
        print(f"WARNING: SEC fetch failed for {ticker}: {error}")
        return []

    records, scanned = [], 0
    rows = zip(recent.get("form", []), recent.get("accessionNumber", []), recent.get("primaryDocument", []))
    for form, accession, document in rows:
        if form not in config["sec_forms"]:
            continue
        scanned += 1
        if scanned > config["sec_recent_filing_scan_limit"]:
            break

        url = SEC_ARCHIVE.format(cik=int(cik), accession=accession.replace("-", ""), doc=document)
        await throttle.wait()
        title, text = await page_text(session, url, sec_headers, config["article_timeout_seconds"])
        if keyword_re.search(f"{title or ''} {text}"):
            records.append(event_record(ticker, "sec", title or f"{ticker} {form}", text, keyword_re))
        if len(records) >= config["sec_filing_limit_per_ticker"]:
            break
    return records


async def news_records(
    session: aiohttp.ClientSession,
    ticker: str,
    config: dict[str, Any],
    keyword_re: re.Pattern[str],
) -> list[dict[str, Any]]:
    try:
        raw_news = await asyncio.wait_for(
            asyncio.to_thread(load_yahoo_news, ticker, config["news_limit_per_ticker"]),
            timeout=config["http_timeout_seconds"],
        )
    except Exception as error:
        print(f"WARNING: Yahoo Finance failed for {ticker}: {error}")
        return []

    records, seen = [], set()
    for item in raw_news:
        title, summary, url = yahoo_news_fields(item)
        if not url or url in seen or not keyword_re.search(f"{title or ''} {summary}"):
            continue
        seen.add(url)
        article_title, text = await page_text(session, url, HEADERS, config["article_timeout_seconds"])
        text = text or summary
        if keyword_re.search(f"{article_title or title or ''} {text}"):
            records.append(event_record(ticker, "yahoo_finance", title or article_title or ticker, text, keyword_re))
    return records


def load_yahoo_news(ticker: str, limit: int) -> list[dict[str, Any]]:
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
    try:
        async with session.get(url, headers=headers, timeout=aiohttp.ClientTimeout(total=timeout_seconds)) as response:
            if response.status in {401, 403}:
                return None, ""
            response.raise_for_status()
            return html_to_text(await response.text(errors="ignore"))
    except (aiohttp.ClientError, asyncio.TimeoutError):
        return None, ""
