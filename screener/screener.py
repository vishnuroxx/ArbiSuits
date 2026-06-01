from __future__ import annotations

import asyncio
import json
from collections import defaultdict
from pathlib import Path
import re
from typing import Any
import warnings

import aiohttp

from .concepts import run_concepts
from .screener_helper import SecThrottle, load_sec_headers
from .sources import (
    discover_universe,
    fetch_event_records,
    screen_prices,
)


SCREENER_DIR = Path(__file__).resolve().parent
CONFIG_FILE = SCREENER_DIR / "screener_config.json"


def load_config() -> dict[str, Any]:
    config = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    output_file = Path(config["output_file"])
    config["output_file"] = output_file if output_file.is_absolute() else SCREENER_DIR / output_file
    return config


async def run() -> list[str]:
    config = load_config()
    terms = sorted((re.escape(word) for word in config["keywords"]), key=len, reverse=True)
    keyword_re = re.compile(r"(?<!\w)(?:" + "|".join(terms) + r")(?!\w)", re.IGNORECASE)
    sec_headers = load_sec_headers(config)
    sec_throttle = SecThrottle(config["sec_rate_limit_per_second"])
    warnings.filterwarnings("ignore", message=".*Timestamp.utcnow.*")

    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=config["http_timeout_seconds"])) as session:
        universe = await discover_universe(session, config, sec_headers, sec_throttle)
        price_signals = await screen_prices(list(universe), config)
        screened_targets = {
            ticker: universe[ticker]
            for ticker, signal in price_signals.items()
            if signal["passes_price_screen"]
        }
        event_sec_filings, event_news = await fetch_event_records(
            session, screened_targets, config, sec_headers, sec_throttle, keyword_re
        )

    records_by_ticker: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for record in [*event_sec_filings, *event_news]:
        records_by_ticker[record["ticker"]].append(record)

    candidates = []
    for ticker in screened_targets:
        records = records_by_ticker.get(ticker, [])
        score, checks = run_concepts(records, price_signals[ticker], config["checks"])
        if score < config["min_score"]:
            continue
        candidates.append((ticker, score, checks["price_dislocation"]["score"], checks["event_trigger"]["records"]))

    candidates.sort(key=lambda item: item[1:], reverse=True)
    return [ticker for ticker, *_ in candidates]


def main() -> None:
    config = load_config()
    tickers = asyncio.run(run())
    config["output_file"].write_text(json.dumps(tickers, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {config['output_file']}")
    print(json.dumps(tickers, indent=2))


if __name__ == "__main__":
    main()
