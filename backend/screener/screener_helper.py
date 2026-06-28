from __future__ import annotations

import asyncio
import os
import re
import time
from typing import Any

from dotenv import load_dotenv
from lxml import html
from lxml.etree import ParserError

from ..models.screenerModels import EventRecord, PriceSignal, ScreenerConfig

class SecThrottle:
    """Serialize SEC requests so the pipeline respects the configured rate limit."""

    def __init__(self, requests_per_second: int) -> None:
        self.lock = asyncio.Lock()
        self.interval = 1 / requests_per_second
        self.next_request = 0.0

    async def wait(self) -> None:
        """Wait until the next SEC request slot is available."""
        async with self.lock:
            delay = self.next_request - time.monotonic()
            if delay > 0:
                await asyncio.sleep(delay)
            self.next_request = time.monotonic() + self.interval


def load_sec_headers(config: ScreenerConfig) -> dict[str, str]:
    """Build SEC request headers from config and SEC_EMAIL."""
    load_dotenv()
    email = os.getenv("SEC_EMAIL")
    if not email:
        raise RuntimeError("SEC_EMAIL is missing from .env")
    return {"Accept-Encoding": "gzip, deflate", "User-Agent": f"{config.sec_user_agent_name} {email}"}


def normalize_symbol(value: Any) -> str:
    """Return a normalized ticker symbol."""
    return str(value or "").upper().replace(".", "-")


def is_simple_symbol(value: str) -> bool:
    """Return whether a ticker is a simple US exchange symbol."""
    return bool(re.fullmatch(r"[A-Z][A-Z0-9-]{0,5}", value))


def clean_text(value: str) -> str:
    """Collapse whitespace in extracted text."""
    return re.sub(r"\s+", " ", value).strip()


def html_to_text(markup: str) -> tuple[str | None, str]:
    """Extract a page title and readable body text from HTML."""
    try:
        # Converts HTML into a python lxml tree for easy processing.
        tree = html.fromstring(markup.encode("utf-8", errors="ignore"))
    except (ParserError, ValueError):
        return None, clean_text(markup)

    # Removes unwanted tags from the tree.
    for node in tree.xpath("//script|//style|//noscript|//template|//nav|//footer|//header|//aside|//form|//iframe"):
        node.drop_tree()

    # Extract title, paragraph and text from tree object.
    title = clean_text(" ".join(tree.xpath("//title/text()"))) or None
    paragraphs = [clean_text(" ".join(node.xpath(".//text()"))) for node in tree.xpath("//article//p|//main//p|//p")]
    text = "\n\n".join(dict.fromkeys(paragraph for paragraph in paragraphs if len(paragraph) >= 35))
    return title, text or clean_text(" ".join(tree.xpath("//body//text()") or tree.xpath("//text()")))


def to_float(value: Any) -> float | None:
    """Convert a value to float, returning None when conversion fails."""
    try:
        return None if value is None else float(value)
    except (TypeError, ValueError):
        return None


def pct_change(start: float | None, end: float | None) -> float | None:
    """Return percentage change from start to end."""
    return None if start in (None, 0) or end is None else (end - start) / start


def distress_rank(signal: PriceSignal) -> float:
    """Score how distressed a price signal looks for sorting."""
    distance = signal.distance_from_52w_low
    return (
        1.0 - min(1.0, max(0.0, distance if distance is not None else 1.0))
        + max(0.0, -(signal.drawdown_30d or 0.0))
        + 0.5 * max(0.0, -(signal.drawdown_5d or 0.0))
    )


def sec_company_symbols(payload: dict[str, Any], exchanges: list[str]) -> dict[str, str]:
    """Map SEC-listed ticker symbols to zero-padded CIKs for selected exchanges."""
    field_index = {name: index for index, name in enumerate(payload.get("fields", []))}
    ticker_idx = field_index.get("ticker")
    cik_idx = field_index.get("cik")
    exchange_idx = field_index.get("exchange")
    if ticker_idx is None or cik_idx is None or exchange_idx is None:
        return {}

    allowed_exchanges = {exchange.upper() for exchange in exchanges}
    max_index = max(ticker_idx, cik_idx, exchange_idx)
    symbols = {}
    for row in payload.get("data", []):
        if len(row) <= max_index:
            continue

        symbol = normalize_symbol(row[ticker_idx])
        exchange = str(row[exchange_idx]).upper()
        if exchange in allowed_exchanges and is_simple_symbol(symbol):
            symbols[symbol] = str(row[cik_idx]).zfill(10)
    return symbols


def ticker_frame(history: Any, ticker: str) -> Any:
    """Return one ticker's frame from yfinance single- or multi-ticker output."""
    columns = getattr(history, "columns", None)
    # If column has more than 1 level, it is a multi-level ticker dataframe, extract the ticker we want.
    if columns is not None and columns.nlevels > 1 and ticker in columns.get_level_values(0):
        return history[ticker]
    # If column has only 1 level, it is a single-level ticker dataframe, return it as is.
    return history


def price_signal(ticker: str, data: Any) -> PriceSignal:
    """Calculate price, drawdown, low-distance, and volume signals for a ticker."""
    # Obtain the close price column, if the column does not exist, return early.
    closes = data["Close"].dropna() if data is not None and "Close" in data else []
    if len(closes) == 0:
        return PriceSignal(ticker=ticker)

    current, low, high = to_float(closes.iloc[-1]), to_float(closes.min()), to_float(closes.max())
    volume_ratio = None
    volumes = data.get("Volume")
    if volumes is not None:
        # Removes missing volumn values.
        volumes = volumes.dropna()
        if not volumes.empty:
            recent_volume = to_float(volumes.iloc[-1])
            average_volume = to_float(volumes.tail(30).mean())
            # Volume ratio = recent volume / average volume.
            volume_ratio = None if recent_volume is None or average_volume in (None, 0) else recent_volume / average_volume

    return PriceSignal(
        ticker=ticker,
        current_price=current,
        low_52w=low,
        high_52w=high,
        distance_from_52w_low=pct_change(low, current),
        # Drawdown is the peak-to-trough decline during a specific period. Drawdown = (curr_price - close) / close.
        drawdown_30d=pct_change(to_float(closes.iloc[len(closes)-22 : ].max()) if len(closes) >= 22 else None, current),
        drawdown_5d=pct_change(to_float(closes.iloc[len(closes)- 6].max()) if len(closes) >= 6 else None, current),
        volume_ratio_30d=volume_ratio,
    )


def yahoo_news_fields(item: Any) -> tuple[str | None, str, str | None]:
    """Extract title, summary, and URL from Yahoo Finance news payload variants."""
    content = item.get("content") if isinstance(item, dict) else {}
    content = content if isinstance(content, dict) else {}
    url_data = content.get("canonicalUrl") or content.get("clickThroughUrl") or {}
    url = item.get("link") or item.get("url") or (url_data.get("url") if isinstance(url_data, dict) else None)
    title = item.get("title") or content.get("title")
    summary = item.get("summary") or content.get("summary") or content.get("description") or ""
    return title, summary, url


def event_record(ticker: str, source: str, title: str, text: str, keyword_re: re.Pattern[str]) -> EventRecord:
    """Build the compact event record used by concept scoring."""
    haystack = f"{title} {text or ''}"
    return EventRecord(
        ticker=ticker,
        source=source,
        matched_keywords=sorted({match.group(0).lower() for match in keyword_re.finditer(haystack)}),
    )
