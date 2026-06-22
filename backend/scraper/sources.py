from __future__ import annotations

import asyncio
import os
import re
import time
from collections.abc import Iterable
from typing import Any

import aiohttp
from dotenv import load_dotenv
from lxml import html
from lxml.etree import ParserError
import yfinance as yf

from . import scraper_config as config


# Create a reusable Regex Pattern Object which
# joins all keywords in config.KEYWORDS into 1
# big regex rule.
KEYWORD_RE = re.compile(
    r"(?<!\w)(?:"
    + "|".join(re.escape(word) for word in sorted(config.KEYWORDS, key=len, reverse=True))
    + r")(?!\w)",
    re.IGNORECASE,
)


class SecThrottle:
    """ Keeps SEC requests at or below 10 requests per second """

    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._next_request = 0.0
        self._interval = 1 / config.SEC_RATE_LIMIT_PER_SECOND

    # Pauses only 
    async def wait(self) -> None:
        async with self._lock:
            now = time.monotonic()
            # If we are too early to make the next requestt, pause until the next request is allowed.
            if now < self._next_request:
                await asyncio.sleep(self._next_request - now)
            self._next_request = time.monotonic() + self._interval # Update the next allowed request time.


def load_sec_headers() -> dict[str, str]:
    """ Builds the SEC header to be used to build the SEC URL """

    load_dotenv()
    sec_email = os.getenv("SEC_EMAIL")
    if not sec_email:
        raise RuntimeError("SEC_EMAIL is missing from .env")

    return {
        "Accept-Encoding": "gzip, deflate",
        "User-Agent": f"{config.SEC_USER_AGENT_NAME} {sec_email}",
    }


async def fetch_sec_filings(
    session: aiohttp.ClientSession,
    ticker: str,
    cik: str,
    headers: dict[str, str],
    throttle: SecThrottle,
) -> list[dict[str, Any]]:
    """ Fetch configured SEC filing forms and extract filing text """

    # 1. Throttle
    await throttle.wait()
    url = config.SEC_SUBMISSIONS_URL.format(cik=cik)

    # 2. Query SEC 8K URL and store data into "recent"
    try:
        async with session.get(url, headers=headers) as response:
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
        recent.get("reportDate", []),
    )

    # 3. Filter for SEC 8K and Prepare Data Structure
    for form, accession, document, filing_date, report_date in rows:
        if form not in config.SEC_FORMS:
            continue

        # Build SEC 8K's URL
        filing_url = config.SEC_ARCHIVE_URL.format(
            cik=int(cik),
            accession=accession.replace("-", ""),
            doc=document,
        )
        title, text = await fetch_sec_document_text(session, filing_url, headers, throttle)
        filings.append(
            {
                "ticker": ticker,
                "source": "sec",
                "form": form,
                "title": title or f"{ticker} {form}",
                "filing_date": filing_date,
                "report_date": report_date,
                "url": filing_url,
                "matched_keywords": find_matched_keywords(title, text),
                "text": truncate_text_around_keyword(text, config.SEC_TEXT_MAX_CHARS),
                "snippet": extract_keyword_snippet(text),
            }
        )
        if len(filings) >= config.SEC_FILING_LIMIT_PER_TICKER:
            break

    return filings


async def fetch_sec_document_text(
    session: aiohttp.ClientSession,
    url: str,
    headers: dict[str, str],
    throttle: SecThrottle,
) -> tuple[str | None, str]:
    """ Downloads 1 SEC filing document and converts HTML/Text/Markup into reliable title and main text """

    await throttle.wait()
    try:
        async with session.get(url, headers=headers) as response:
            response.raise_for_status()
            markup = await response.text(errors="ignore") # Read the HTTP response body and decode it into a Python string
    except (aiohttp.ClientError, asyncio.TimeoutError) as error:
        print(f"WARNING: SEC document fetch failed: {url} ({error})")
        return None, ""

    return extract_readable_text(markup)


async def fetch_yahoo_news(ticker: str) -> list[dict[str, Any]]:
    """ This function fetches Yahoo Finance news for one stock ticker and returns a clean list of article dictionaries """

    try:
        # Query for raw news with set timeout
        raw_news = await asyncio.wait_for(
            # Run yf.Ticker inside a separate background thread so the async event loop stays free.
            asyncio.to_thread(lambda: yf.Ticker(ticker).news or []),
            timeout=config.YAHOO_TIMEOUT_SECONDS,
        )
    except Exception as error:
        print(f"WARNING: Yahoo Finance failed for {ticker}: {error}")
        return []

    articles = []
    seen_urls = set()
    for item in raw_news:
        if not isinstance(item, dict):
            continue

        content = item.get("content") or {}
        # Find the article URL
        url = (
            item.get("link")
            or item.get("url")
            or _nested_url(content, "canonicalUrl")
            or _nested_url(content, "clickThroughUrl")
        )
        if not url or url in seen_urls:
            continue

        seen_urls.add(url)
        # Build the clean article dictionary
        articles.append(
            {
                "ticker": ticker,
                "source": "yahoo_finance",
                "title": item.get("title") or content.get("title"),
                "publisher": item.get("publisher") or _publisher_name(content.get("provider")),
                "published_at": (
                    item.get("providerPublishTime")
                    or item.get("pubDate")
                    or content.get("pubDate")
                    or content.get("displayTime")
                ),
                "url": url,
            }
        )
        if len(articles) >= config.NEWS_LIMIT_PER_TICKER:
            break

    return articles


async def fetch_article_text(
    session: aiohttp.ClientSession,
    article: dict[str, Any],
) -> dict[str, Any] | None:
    """ Downloads the raw webpage and then extracts and clean-truncates around key terms """

    # 1. Get the webpage content at web address
    try:
        async with session.get(
            article["url"],
            headers=config.BROWSER_HEADERS,
            timeout=aiohttp.ClientTimeout(total=config.ARTICLE_TIMEOUT_SECONDS),
        ) as response:
            if response.status in {401, 403}:
                print(f"WARNING: blocked article {response.status}: {article['url']}")
                return None
            if response.status >= 400:
                print(f"WARNING: article HTTP {response.status}: {article['url']}")
                return None
            markup = await response.text(errors="ignore")
    except (aiohttp.ClientError, asyncio.TimeoutError) as error:
        print(f"WARNING: article failed: {article['url']} ({error})")
        return None

    # 2. Extract webpage title and split the core text into individual paragraphs
    html_title, paragraphs = extract_title_and_paragraphs(markup)
    if not paragraphs:
        return None

    # 3. Prepare organised dictionary format
    title = article.get("title") or html_title
    text = truncate_text_around_keyword("\n\n".join(paragraphs), config.ARTICLE_TEXT_MAX_CHARS)
    return {
        **article,
        "title": title,
        "matched_keywords": find_matched_keywords(title, text),
        "text": text,
        "snippet": extract_keyword_snippet(text),
        "paragraph_count": len(paragraphs),
    }


def keep_keyword_hits(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """ Filters a list of items to keep if a keyword is found within either their title or text body """
    return [item for item in items if has_keyword(item.get("title"), item.get("text"))]


def has_keyword(*values: str | None) -> bool:
    """ Boolean checker if the list of texts has a keyword """
    return any(KEYWORD_RE.search(value or "") for value in values)


def find_matched_keywords(*values: str | None) -> list[str]:
    """ Returns a list of matching lowercased keyword strings from multiple text fields """
    haystack = " ".join(value or "" for value in values)
    # For every text that matches the regex, turn it to lowercase form
    found = {match.group(0).lower() for match in KEYWORD_RE.finditer(haystack)}
    return sorted(found)


def extract_keyword_snippet(text: str) -> str | None:
    """ Extracts a clean snippet of text centred around a found keyword """
    match = KEYWORD_RE.search(text or "")
    if not match:
        return None

    start = max(match.start() - config.KEYWORD_CONTEXT_CHARS, 0)
    end = min(match.end() + config.KEYWORD_CONTEXT_CHARS, len(text))
    return _normalize_whitespace(text[start:end])


def extract_readable_text(markup: str) -> tuple[str | None, str]:
    """ Takes in a string of HTML/XML and returns a tuple containing the page title and main text """

    try:
        tree = _parse_html_tree(markup)
    except (ParserError, ValueError):
        return None, ""

    # Delete junk elements from the html
    junk = (
        # Target invisible code blocks like tracking scripts and styling rules. 
        # Target navigation bars, headers, footers and sidebars.
        "//script|//style|//noscript|//template|//nav|//footer|//header|//aside|//form|"
        # Converts all styling rules to lowercase.
        "//*[contains(translate(@style, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'display:none')]|"
        # Target specialized, automated corporte financial data headers and bookkeeping data inside <ix:header> tags.
        "//*[local-name()='header' and namespace-uri()='http://www.xbrl.org/2013/inlineXBRL']"
    )
    for node in tree.xpath(junk):
        node.drop_tree()

    title = _normalize_whitespace(" ".join(tree.xpath("//title/text()"))) or None
    article_text = _normalize_whitespace(" ".join(tree.xpath("//article//text()")))
    body_text = _normalize_whitespace(" ".join(tree.xpath("//body//text()")))
    all_text = _normalize_whitespace(" ".join(tree.xpath("//text()")))
    return title, article_text or body_text or all_text


def extract_title_and_paragraphs(markup: str) -> tuple[str | None, list[str]]:
    """ Converts raw HTML text to a text title and a list of paragraphs """
    try:
        # Converts markup (HTML) into a Python string
        tree = _parse_html_tree(markup)
    except (ParserError, ValueError):
        return None, []

    # Deletes unwanted tags and their nested contents
    for node in tree.xpath("//script|//style|//noscript|//template"):
        node.drop_tree()

    title = _normalize_whitespace(" ".join(tree.xpath("//title/text()"))) or None
    # For every <p> paragraph, get all text pieces in it (including nested texts),
    # then combine them into 1 string separated by spaces and then clean that text.
    paragraphs = [
        text
        for text in (_normalize_whitespace(" ".join(node.xpath(".//text()"))) for node in tree.xpath("//p"))
        if len(text) >= config.ARTICLE_MIN_PARAGRAPH_CHARS
    ]
    return title, paragraphs


def unique_articles(items: Iterable[dict[str, Any]]) -> list[dict[str, Any]]:
    """ Returns a set of articles (dict) with unique urls """
    articles = []
    seen_urls = set()
    for item in items:
        url = item.get("url")
        if not url or url in seen_urls:
            continue
        seen_urls.add(url)
        articles.append(item)
    return articles


def _nested_url(content: Any, key: str) -> str | None:
    """ Extracts a url string nested inside a dictionary type """
    value = content.get(key) if isinstance(content, dict) else None
    return value.get("url") if isinstance(value, dict) else None


def _publisher_name(value: Any) -> str | None:
    """ Extracts a publisher's name from any data type """
    if isinstance(value, dict):
        return value.get("displayName") or value.get("name")
    return value if isinstance(value, str) else None


def _normalize_whitespace(value: str) -> str:
    """ Replaces one or more whitespace with a single whitespace """
    return re.sub(r"\s+", " ", value).strip()


def _parse_html_tree(markup: str):
    """ Converts raw HTML string into a structured HTML tree object """
    return html.fromstring(markup.encode("utf-8", errors="ignore"))


def truncate_text_around_keyword(text: str, max_chars: int) -> str:
    """ Truncates text around a keyword down to a maximum character limit """
    if len(text) <= max_chars:
        return text

    # 1. If keywords are not found, return the first max_chars of text
    match = KEYWORD_RE.search(text)
    if not match:
        return text[:max_chars].rstrip() + "..."

    # 2. If keywords are found, create a sliding window of size max_char
    # and attempt to place the keyword roughy 1/3 of the way into the window
    start = max(match.start() - max_chars // 3, 0)
    end = min(start + max_chars, len(text))
    # If window hits the end of the text, expand the window backwards
    start = max(end - max_chars, 0)

    prefix = "..." if start else ""
    suffix = "..." if end < len(text) else ""
    return prefix + text[start:end].strip() + suffix
