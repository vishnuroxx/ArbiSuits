from __future__ import annotations

import asyncio
import json
from collections import defaultdict
from datetime import UTC, datetime
from pathlib import Path
import re
from typing import Any
import warnings

import aiohttp
import yfinance as yf

from .concepts import run_concepts
from .sources import (
CACHE_DIR,
    SecThrottle,
    fetch_article_texts,
    fetch_financials,
    fetch_sec_filings,
    fetch_yahoo_news,
    load_sec_headers,
)


SCREENER_DIR = Path(__file__).resolve().parent
CONFIG_FILE = SCREENER_DIR / "screener_config.json"


def load_config() -> dict[str, Any]:
    config = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    output_file = Path(config["output_file"])
    config["output_file"] = output_file if output_file.is_absolute() else SCREENER_DIR / output_file
    config["targets"] = {ticker.upper(): str(cik).zfill(10) for ticker, cik in config["targets"].items()}
    return config


async def run(config: dict[str, Any] | None = None) -> dict[str, Any]:
    config = config or load_config()
    terms = sorted((re.escape(word) for word in config["keywords"]), key=len, reverse=True)
    keyword_re = re.compile(r"(?<!\w)(?:" + "|".join(terms) + r")(?!\w)", re.IGNORECASE)
    sec_headers = load_sec_headers(config)
    sec_throttle = SecThrottle(config["sec_rate_limit_per_second"])
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    warnings.filterwarnings("ignore", message=".*Timestamp.utcnow.*", module=r"yfinance\..*")
    try:
        yf.set_tz_cache_location(str(CACHE_DIR))
    except AttributeError:
        pass

    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=config["http_timeout_seconds"])) as session:
        # 1. Fetch SEC filings and Yahoo news summaries at the same time.
        sec_tasks = [
            fetch_sec_filings(session, ticker, cik, config, sec_headers, sec_throttle, keyword_re)
            for ticker, cik in config["targets"].items()
        ]
        news_tasks = [fetch_yahoo_news(ticker, config, keyword_re) for ticker in config["targets"]]
        sec_batches, news_batches = await asyncio.gather(
            asyncio.gather(*sec_tasks),
            asyncio.gather(*news_tasks),
        )

        # 2. Only download article bodies after the title/summary hits a legal keyword.
        news_summaries = []
        seen_urls = set()
        for batch in news_batches:
            for item in batch:
                if item["url"] in seen_urls:
                    continue
                seen_urls.add(item["url"])
                news_summaries.append(item)
        legal_news = await fetch_article_texts(session, news_summaries, config, keyword_re)

    legal_sec_filings = [item for batch in sec_batches for item in batch]
    legal_records = [*legal_sec_filings, *legal_news]

    # 3. Pull financials only for tickers that passed the legal-event filter.
    flagged_tickers = sorted({record["ticker"] for record in legal_records})
    financials = await asyncio.gather(*(fetch_financials(ticker) for ticker in flagged_tickers))

    records_by_ticker: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for record in legal_records:
        records_by_ticker[record["ticker"]].append(record)

    financials_by_ticker = {item["ticker"]: item for item in financials}
    candidates = []
    for ticker, records in records_by_ticker.items():
        stock_financials = financials_by_ticker.get(ticker, {"ticker": ticker})
        score, checks = run_concepts(records, stock_financials, config["checks"])
        if score < config["min_score"]:
            continue

        markdown = [f"## {ticker}"]
        for record in records[:5]:
            meta = " | ".join(str(value) for value in (record["source"], record.get("form"), record.get("published_at")) if value)
            markdown.append(
                f"### {record['title']}\n\n{meta}\n\n"
                f"{record.get('snippet') or record['text'][:1000]}\n\nSource: {record['url']}"
            )

        candidates.append(
            {
                "ticker": ticker,
                "score": score,
                "matched_keywords": sorted({word for record in records for word in record["matched_keywords"]}),
                "checks": checks,
                "financials": stock_financials,
                "supporting_markdown": "\n\n".join(markdown),
                "evidence": sorted(records, key=lambda item: str(item.get("published_at") or ""), reverse=True),
            }
        )

    candidates.sort(key=lambda item: item["score"], reverse=True)
    return {
        "generated_at": datetime.now(UTC).isoformat(),
        "targets": config["targets"],
        "keywords": config["keywords"],
        "checks": config["checks"],
        "counts": {
            "legal_sec_filings": len(legal_sec_filings),
            "legal_news": len(legal_news),
            "legal_records": len(legal_records),
            "candidates": len(candidates),
        },
        "candidates": candidates,
        "legal_records": legal_records,
    }


def main() -> None:
    config = load_config()
    data = asyncio.run(run(config))
    config["output_file"].write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {config['output_file']}")
    print(json.dumps(data["counts"], indent=2))


if __name__ == "__main__":
    main()
