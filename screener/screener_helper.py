from __future__ import annotations

import asyncio
import os
import re
import time
from typing import Any

from dotenv import load_dotenv
from lxml import html
from lxml.etree import ParserError


class SecThrottle:
    def __init__(self, requests_per_second: int) -> None:
        self.lock = asyncio.Lock()
        self.interval = 1 / requests_per_second
        self.next_request = 0.0

    async def wait(self) -> None:
        async with self.lock:
            delay = self.next_request - time.monotonic()
            if delay > 0:
                await asyncio.sleep(delay)
            self.next_request = time.monotonic() + self.interval


def load_sec_headers(config: dict[str, Any]) -> dict[str, str]:
    load_dotenv()
    email = os.getenv("SEC_EMAIL")
    if not email:
        raise RuntimeError("SEC_EMAIL is missing from .env")
    return {"Accept-Encoding": "gzip, deflate", "User-Agent": f"{config['sec_user_agent_name']} {email}"}


def normalize_symbol(value: Any) -> str:
    return str(value or "").upper().replace(".", "-")


def is_simple_symbol(value: str) -> bool:
    return bool(re.fullmatch(r"[A-Z][A-Z0-9-]{0,5}", value))


def clean_text(value: str) -> str:
    return re.sub(r"\s+", " ", value).strip()


def html_to_text(markup: str) -> tuple[str | None, str]:
    try:
        tree = html.fromstring(markup.encode("utf-8", errors="ignore"))
    except (ParserError, ValueError):
        return None, clean_text(markup)

    for node in tree.xpath("//script|//style|//noscript|//template|//nav|//footer|//header|//aside|//form|//iframe"):
        node.drop_tree()
    title = clean_text(" ".join(tree.xpath("//title/text()"))) or None
    paragraphs = [clean_text(" ".join(node.xpath(".//text()"))) for node in tree.xpath("//article//p|//main//p|//p")]
    text = "\n\n".join(dict.fromkeys(paragraph for paragraph in paragraphs if len(paragraph) >= 35))
    return title, text or clean_text(" ".join(tree.xpath("//body//text()") or tree.xpath("//text()")))


def to_float(value: Any) -> float | None:
    try:
        return None if value is None else float(value)
    except (TypeError, ValueError):
        return None


def pct_change(start: float | None, end: float | None) -> float | None:
    return None if start in (None, 0) or end is None else (end - start) / start


def distress_rank(signal: dict[str, Any]) -> float:
    distance = signal.get("distance_from_52w_low")
    return (
        1.0 - min(1.0, max(0.0, distance if distance is not None else 1.0))
        + max(0.0, -(signal.get("drawdown_30d") or 0.0))
        + 0.5 * max(0.0, -(signal.get("drawdown_5d") or 0.0))
    )


def sec_company_symbols(payload: dict[str, Any], exchanges: list[str]) -> dict[str, str]:
    fields = payload.get("fields", [])
    try:
        ticker_idx, cik_idx, exchange_idx = fields.index("ticker"), fields.index("cik"), fields.index("exchange")
    except ValueError:
        return {}

    allowed_exchanges = {exchange.upper() for exchange in exchanges}
    symbols = {}
    for row in payload.get("data", []):
        symbol = normalize_symbol(row[ticker_idx])
        if str(row[exchange_idx]).upper() in allowed_exchanges and is_simple_symbol(symbol):
            symbols[symbol] = str(row[cik_idx]).zfill(10)
    return symbols


def ticker_frame(history: Any, ticker: str) -> Any:
    columns = getattr(history, "columns", None)
    if columns is not None and columns.nlevels > 1 and ticker in columns.get_level_values(0):
        return history[ticker]
    return history


def price_signal(ticker: str, data: Any) -> dict[str, Any]:
    closes = data["Close"].dropna() if data is not None and "Close" in data else []
    if len(closes) == 0:
        return {"ticker": ticker, "passes_price_screen": False}

    volumes = data.get("Volume")
    current, low, high = to_float(closes.iloc[-1]), to_float(closes.min()), to_float(closes.max())
    volume_ratio = None
    if volumes is not None and not volumes.dropna().empty:
        recent_volume = to_float(volumes.dropna().iloc[-1])
        average_volume = to_float(volumes.dropna().tail(30).mean())
        volume_ratio = None if recent_volume is None or average_volume in (None, 0) else recent_volume / average_volume

    return {
        "ticker": ticker,
        "current_price": current,
        "low_52w": low,
        "high_52w": high,
        "distance_from_52w_low": pct_change(low, current),
        "drawdown_30d": pct_change(to_float(closes.iloc[-22]) if len(closes) >= 22 else None, current),
        "drawdown_5d": pct_change(to_float(closes.iloc[-6]) if len(closes) >= 6 else None, current),
        "volume_ratio_30d": volume_ratio,
        "passes_price_screen": False,
    }


def yahoo_news_fields(item: Any) -> tuple[str | None, str, str | None]:
    content = item.get("content") if isinstance(item, dict) else {}
    content = content if isinstance(content, dict) else {}
    url_data = content.get("canonicalUrl") or content.get("clickThroughUrl") or {}
    url = item.get("link") or item.get("url") or (url_data.get("url") if isinstance(url_data, dict) else None)
    title = item.get("title") or content.get("title")
    summary = item.get("summary") or content.get("summary") or content.get("description") or ""
    return title, summary, url


def event_record(ticker: str, source: str, title: str, text: str, keyword_re: re.Pattern[str]) -> dict[str, Any]:
    return {
        "ticker": ticker,
        "source": source,
        "matched_keywords": sorted({match.group(0).lower() for match in keyword_re.finditer(f"{title} {text or ''}")}),
    }
