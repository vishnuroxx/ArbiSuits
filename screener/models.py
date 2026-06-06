from __future__ import annotations

from pathlib import Path

from pydantic import BaseModel


class PriceScreenRules(BaseModel):
    """Configured thresholds for price distress screening."""

    max_distance_from_52w_low: float
    min_30d_drawdown: float
    min_5d_drawdown: float


class ScreenerConfig(BaseModel):
    """Validated screener configuration loaded from JSON."""

    universe_exchanges: list[str]
    yahoo_predefined_screeners: list[str]
    yahoo_screener_count: int
    max_universe_size: int
    max_screened_targets: int
    price_timeout_seconds: int
    price_screen: PriceScreenRules
    keywords: list[str]
    checks: dict[str, float]
    sec_forms: list[str]
    sec_user_agent_name: str
    sec_rate_limit_per_second: int
    sec_filing_limit_per_ticker: int
    sec_recent_filing_scan_limit: int
    news_limit_per_ticker: int
    http_timeout_seconds: int
    article_timeout_seconds: int
    min_score: float
    output_file: Path


class PriceSignal(BaseModel):
    """Calculated market distress signal for a ticker."""

    ticker: str
    current_price: float | None = None
    low_52w: float | None = None
    high_52w: float | None = None
    distance_from_52w_low: float | None = None
    drawdown_30d: float | None = None
    drawdown_5d: float | None = None
    volume_ratio_30d: float | None = None
    passes_price_screen: bool = False


class EventRecord(BaseModel):
    """Compact SEC/news evidence used by concept scoring."""

    ticker: str
    source: str
    matched_keywords: list[str]
