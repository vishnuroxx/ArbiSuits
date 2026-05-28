from __future__ import annotations

import asyncio
import os
import re
import time
from pathlib import Path
from typing import Any

import aiohttp
from dotenv import load_dotenv
from lxml import html
from lxml.etree import ParserError
import yfinance as yf


SEC_SUBMISSIONS_URL = "https://data.sec.gov/submissions/CIK{cik}.json"
SEC_ARCHIVE_URL = "https://www.sec.gov/Archives/edgar/data/{cik}/{accession}/{doc}"
CACHE_DIR = Path(__file__).resolve().parent / ".cache" / "yfinance"
BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}


class SecThrottle:
    """Keeps SEC requests under the configured request rate."""

    def __init__(self, requests_per_second: int) -> None:
        self._lock = asyncio.Lock()
        self._interval = 1 / requests_per_second
        self._next_request = 0.0

    async def wait(self) -> None:
        async with self._lock:
            now = time.monotonic()
            if now < self._next_request:
                await asyncio.sleep(self._next_request - now)
            self._next_request = time.monotonic() + self._interval


def load_sec_headers(config: dict[str, Any]) -> dict[str, str]:
    """Builds the SEC-required user agent header."""

    load_dotenv()
    sec_email = os.getenv("SEC_EMAIL")
    if not sec_email:
        raise RuntimeError("SEC_EMAIL is missing from .env")
    return {
        "Accept-Encoding": "gzip, deflate",
        "User-Agent": f"{config['sec_user_agent_name']} {sec_email}",
    }


async def fetch_sec_filings(
    session: aiohttp.ClientSession,
    ticker: str,
    cik: str,
    config: dict[str, Any],
    headers: dict[str, str],
    throttle: SecThrottle,
    keyword_re: re.Pattern[str],
) -> list[dict[str, Any]]:
    """Fetches recent SEC filings and keeps only keyword matches."""

    await throttle.wait()
    try:
        async with session.get(SEC_SUBMISSIONS_URL.format(cik=cik), headers=headers) as response:
            response.raise_for_status()
            recent = (await response.json())["filings"]["recent"]
    except (aiohttp.ClientError, asyncio.TimeoutError, KeyError, ValueError) as error:
        print(f"WARNING: SEC fetch failed for {ticker}: {error}")
        return []

    filings = []
    rows = zip(
        recent.get("form", []),
        recent.get("accessionNumber", []),
        recent.get("primaryDocument", []),
        recent.get("filingDate", []),
    )

    for form, accession, document, filing_date in rows:
        if form not in config["sec_forms"]:
            continue

        url = SEC_ARCHIVE_URL.format(cik=int(cik), accession=accession.replace("-", ""), doc=document)
        title, text = await fetch_html_text(session, url, headers, config, throttle)
        if not has_keyword(keyword_re, title, text):
            continue

        filings.append(
            {
                "ticker": ticker,
                "source": "sec",
                "form": form,
                "title": title or f"{ticker} {form}",
                "published_at": filing_date,
                "url": url,
                "matched_keywords": find_keywords(keyword_re, title, text),
                "text": truncate_around_keyword(keyword_re, text, config["max_text_chars"]),
                "snippet": keyword_snippet(keyword_re, text, config["keyword_context_chars"]),
            }
        )
        if len(filings) >= config["sec_filing_limit_per_ticker"]:
            break

    return filings


async def fetch_yahoo_news(ticker: str, config: dict[str, Any], keyword_re: re.Pattern[str]) -> list[dict[str, Any]]:
    """Fetches Yahoo Finance news summaries and short-circuits non-matching titles."""

    def load() -> list[dict[str, Any]]:
        ticker_obj = yf.Ticker(ticker)
        try:
            return ticker_obj.get_news(count=config["news_limit_per_ticker"], tab="all") or []
        except Exception:
            return ticker_obj.news or []

    try:
        raw_news = await asyncio.wait_for(asyncio.to_thread(load), timeout=config["http_timeout_seconds"])
    except Exception as error:
        print(f"WARNING: Yahoo Finance failed for {ticker}: {error}")
        return []

    articles = []
    seen_urls = set()
    for item in raw_news:
        article = clean_yahoo_item(ticker, item)
        if not article or article["url"] in seen_urls:
            continue
        if not has_keyword(keyword_re, article.get("title"), article.get("summary")):
            continue
        seen_urls.add(article["url"])
        articles.append(article)
        if len(articles) >= config["news_limit_per_ticker"]:
            break
    return articles


async def fetch_article_texts(
    session: aiohttp.ClientSession,
    articles: list[dict[str, Any]],
    config: dict[str, Any],
    keyword_re: re.Pattern[str],
) -> list[dict[str, Any]]:
    """Downloads article pages for already keyword-matched news summaries."""

    semaphore = asyncio.Semaphore(config["article_concurrency"])

    async def fetch_one(article: dict[str, Any]) -> dict[str, Any] | None:
        async with semaphore:
            title, text = await fetch_html_text(session, article["url"], BROWSER_HEADERS, config)
        text = text or article.get("summary") or ""
        title = article.get("title") or title
        if not has_keyword(keyword_re, title, text):
            return None
        return {
            **article,
            "title": title,
            "matched_keywords": find_keywords(keyword_re, title, text),
            "text": truncate_around_keyword(keyword_re, text, config["max_text_chars"]),
            "snippet": keyword_snippet(keyword_re, text, config["keyword_context_chars"]),
        }

    results = await asyncio.gather(*(fetch_one(article) for article in articles))
    return [article for article in results if article is not None]


async def fetch_html_text(
    session: aiohttp.ClientSession,
    url: str,
    headers: dict[str, str],
    config: dict[str, Any],
    throttle: SecThrottle | None = None,
) -> tuple[str | None, str]:
    """Downloads HTML and returns a clean title plus Markdown-like text."""

    if throttle:
        await throttle.wait()
    try:
        async with session.get(
            url,
            headers=headers,
            timeout=aiohttp.ClientTimeout(total=config["article_timeout_seconds"]),
        ) as response:
            if response.status in {401, 403}:
                return None, ""
            response.raise_for_status()
            return extract_text(await response.text(errors="ignore"))
    except (aiohttp.ClientError, asyncio.TimeoutError):
        return None, ""


async def fetch_financials(ticker: str) -> dict[str, Any]:
    """Pulls only the fields needed for margin-of-safety and value-trap checks."""

    def load() -> dict[str, Any]:
        ticker_obj = yf.Ticker(ticker)
        fast = safe_value(lambda: dict(ticker_obj.fast_info)) or {}
        balance = safe_value(lambda: ticker_obj.balance_sheet)
        cashflow = safe_value(lambda: ticker_obj.cashflow)
        operating_cash_flow = statement_value(cashflow, "Operating Cash Flow", "Total Cash From Operating Activities")
        capex = statement_value(cashflow, "Capital Expenditure", "Capital Expenditures")
        free_cash_flow = operating_cash_flow + capex if operating_cash_flow is not None and capex is not None else None

        return {
            "ticker": ticker,
            "market_cap": number(fast.get("market_cap")),
            "free_cash_flow": free_cash_flow,
            "operating_cash_flow": operating_cash_flow,
            "current_assets": statement_value(balance, "Current Assets", "Total Current Assets"),
            "current_liabilities": statement_value(balance, "Current Liabilities", "Total Current Liabilities"),
            "total_debt": statement_value(balance, "Total Debt", "Long Term Debt And Capital Lease Obligation"),
            "total_equity": statement_value(balance, "Stockholders Equity", "Total Stockholder Equity"),
        }

    try:
        return await asyncio.wait_for(asyncio.to_thread(load), timeout=20)
    except Exception as error:
        print(f"WARNING: financial fetch failed for {ticker}: {error}")
        return {"ticker": ticker}


def extract_text(markup: str) -> tuple[str | None, str]:
    """Strips scripts, nav, footers, ads, and cookie blocks from HTML."""

    try:
        tree = html.fromstring(markup.encode("utf-8", errors="ignore"))
    except (ParserError, ValueError):
        return None, normalize(markup)

    for node in tree.xpath("//script|//style|//noscript|//template|//nav|//footer|//header|//aside|//form|//iframe"):
        node.drop_tree()
    for node in tree.xpath("//*[@class or @id or @aria-label]"):
        attributes = " ".join(str(value).lower() for value in node.attrib.values())
        if any(word in attributes for word in ("cookie", "consent", "advert", "subscribe", "newsletter", "modal")):
            node.drop_tree()

    title = normalize(" ".join(tree.xpath("//title/text()"))) or None
    paragraphs = [
        text
        for text in (normalize(" ".join(node.xpath(".//text()"))) for node in tree.xpath("//article//p|//main//p|//p"))
        if len(text) >= 35
    ]
    text = "\n\n".join(dict.fromkeys(paragraphs))
    if not text:
        text = normalize(" ".join(tree.xpath("//body//text()") or tree.xpath("//text()")))
    return title, text


def clean_yahoo_item(ticker: str, item: Any) -> dict[str, Any] | None:
    if not isinstance(item, dict):
        return None
    content = item.get("content") or {}
    canonical = content.get("canonicalUrl") if isinstance(content, dict) else None
    clickthrough = content.get("clickThroughUrl") if isinstance(content, dict) else None
    provider = content.get("provider") if isinstance(content, dict) else None
    url = (
        item.get("link")
        or item.get("url")
        or (canonical.get("url") if isinstance(canonical, dict) else None)
        or (clickthrough.get("url") if isinstance(clickthrough, dict) else None)
    )
    if not url:
        return None
    return {
        "ticker": ticker,
        "source": "yahoo_finance",
        "title": item.get("title") or content.get("title"),
        "summary": item.get("summary") or content.get("summary") or content.get("description"),
        "publisher": item.get("publisher") or (provider.get("displayName") if isinstance(provider, dict) else provider),
        "published_at": item.get("providerPublishTime") or item.get("pubDate") or content.get("pubDate"),
        "url": url,
    }


def has_keyword(keyword_re: re.Pattern[str], *values: str | None) -> bool:
    return any(keyword_re.search(value or "") for value in values)


def find_keywords(keyword_re: re.Pattern[str], *values: str | None) -> list[str]:
    text = " ".join(value or "" for value in values)
    return sorted({match.group(0).lower() for match in keyword_re.finditer(text)})


def keyword_snippet(keyword_re: re.Pattern[str], text: str, context_chars: int) -> str | None:
    match = keyword_re.search(text or "")
    if not match:
        return None
    start = max(match.start() - context_chars, 0)
    end = min(match.end() + context_chars, len(text))
    return normalize(text[start:end])


def truncate_around_keyword(keyword_re: re.Pattern[str], text: str, max_chars: int) -> str:
    if len(text) <= max_chars:
        return text
    match = keyword_re.search(text)
    if not match:
        return text[:max_chars].rstrip() + "..."
    start = max(match.start() - max_chars // 3, 0)
    end = min(start + max_chars, len(text))
    start = max(end - max_chars, 0)
    return ("..." if start else "") + text[start:end].strip() + ("..." if end < len(text) else "")


def normalize(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def safe_value(loader):
    try:
        return loader()
    except Exception:
        return None


def number(*values: Any) -> float | None:
    for value in values:
        try:
            if value is not None:
                return float(value)
        except (TypeError, ValueError):
            pass
    return None


def statement_value(statement: Any, *names: str) -> float | None:
    if statement is None or getattr(statement, "empty", True):
        return None
    for name in names:
        if name in statement.index:
            series = statement.loc[name].dropna()
            if not series.empty:
                return number(series.iloc[0])
    return None
