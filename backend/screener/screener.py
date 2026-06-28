from __future__ import annotations

import asyncio
import aiohttp
import json
from collections import defaultdict
from itertools import chain
from pathlib import Path
import re
import warnings

from .concepts import run_concepts
from ..models.screenerModels import EventRecord, ScreenerConfig
from .screener_helper import SecThrottle, load_sec_headers
from .sources import (
    discover_universe,
    fetch_event_records,
    screen_prices,
)


SCREENER_DIR = Path(__file__).resolve().parent
CONFIG_FILE = SCREENER_DIR / "screener_config.json"


def load_config() -> ScreenerConfig:
    """Load screener config and resolve its output path."""
    data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    output_file = Path(data["output_file"])
    data["output_file"] = output_file if output_file.is_absolute() else SCREENER_DIR / output_file
    return ScreenerConfig(**data)


async def run() -> list[str]:
    """Run discovery, price screening, event scanning, and final ranking."""
    config = load_config()
    terms = sorted((re.escape(word) for word in config.keywords), key=len, reverse=True)
    keyword_re = re.compile(r"(?<!\w)(?:" + "|".join(terms) + r")(?!\w)", re.IGNORECASE)
    sec_headers = load_sec_headers(config)
    sec_throttle = SecThrottle(config.sec_rate_limit_per_second)
    warnings.filterwarnings("ignore", message=".*Timestamp.utcnow.*")

    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=config.http_timeout_seconds)) as session:
        universe = await discover_universe(session, config, sec_headers, sec_throttle)
        price_signals = await screen_prices(list(universe), config)

        # select only stocks that pass the price screen
        screened_targets = {
            ticker: universe[ticker]
                for ticker, signal in price_signals.items()
                if signal.passes_price_screen
        }

        event_sec_filings, event_news = await fetch_event_records(
            session, screened_targets, config, sec_headers, sec_throttle, keyword_re
        )

    # 1. Build a dict of tickers and their event records.
    records_by_ticker: dict[str, list[EventRecord]] = defaultdict(list)
    for record in chain(event_sec_filings, event_news):
        records_by_ticker[record.ticker].append(record)

    # 2. Score each ticker based on event records and price signals and filter them out.
    candidates = []
    for ticker in screened_targets:
        records = records_by_ticker[ticker]
        score, checks = run_concepts(records, price_signals[ticker], config.checks)
        if score < config.min_score:
            continue
        candidates.append((ticker, score, checks["price_dislocation"]["score"], checks["event_trigger"]["records"]))

    candidates.sort(key=lambda item: item[1:], reverse=True)
    return [ticker for ticker, *_ in candidates]


async def runScreener() -> list:
    """Run the screener and write the ticker list to configured output."""
    tickers = await run()
    # To remove
    # config = load_config()
    # # Writes the ticker's symbols as text into output file.
    # config.output_file.write_text(json.dumps(tickers, indent=2) + "\n", encoding="utf-8")
    # print(f"Wrote {config.output_file}")
    # print(json.dumps(tickers, indent=2))
    
    return tickers


