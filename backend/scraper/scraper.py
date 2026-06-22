from __future__ import annotations

import asyncio
import json
from datetime import UTC, datetime
from typing import Any

import aiohttp

from . import scraper_config as config
from .sources import (
    SecThrottle,
    unique_articles,
    fetch_article_text,
    fetch_sec_filings,
    fetch_yahoo_news,
    keep_keyword_hits,
    load_sec_headers,
)


async def run() -> dict[str, Any]:
    sec_headers = load_sec_headers()
    sec_throttle = SecThrottle()

    # 1. Opens a reusable networking manager
    async with aiohttp.ClientSession(
        timeout=aiohttp.ClientTimeout(total=config.HTTP_TIMEOUT_SECONDS),
        max_field_size=config.HTTP_MAX_FIELD_SIZE,
    ) as session:
        # 2. Builds a list of pending tasks to download SEC documents for every target stock ticker.
        sec_tasks = [
            fetch_sec_filings(session, ticker, cik, sec_headers, sec_throttle)
            for ticker, cik in config.TARGETS.items()
        ]
        # 3. Builds a parallel list of pending tasks to retrieve media news feeds for the same stock tickers.
        news_tasks = [fetch_yahoo_news(ticker) for ticker in config.TARGETS]

        # 4. Execute SEC downloads and media news queries at the same time.
        sec_batches, news_batches = await asyncio.gather(
            asyncio.gather(*sec_tasks),
            asyncio.gather(*news_tasks),
        )

        sec_filings = [item for batch in sec_batches for item in batch]
        news_urls = unique_articles(item for batch in news_batches for item in batch)
        # 5. Launches 2nd parallel request to visit each unique news link and extract readable text.
        articles = await fetch_articles(session, news_urls)

    # 6. Filter away documents that do not match keywords
    legal_sec_filings = keep_keyword_hits(sec_filings)
    legal_news = keep_keyword_hits(articles)
    legal_records = [*legal_sec_filings, *legal_news]
    return {
        "generated_at": datetime.now(UTC).isoformat(),
        "keywords": list(config.KEYWORDS),
        "targets": config.TARGETS,
        "sec_forms": list(config.SEC_FORMS),
        "counts": {
            "sec_filings": len(sec_filings),
            "legal_sec_filings": len(legal_sec_filings),
            "news_urls": len(news_urls),
            "articles_extracted": len(articles),
            "legal_news": len(legal_news),
            "legal_records": len(legal_records),
        },
        "sec_filings": sec_filings,
        "legal_sec_filings": legal_sec_filings,
        "legal_news": legal_news,
        "legal_records": legal_records,
    }


async def fetch_articles(
    session: aiohttp.ClientSession,
    article_summaries: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    """ Downloads texts for a batch of articles """
    # Create a rule to limit the maximum simultaneous network downloads.
    semaphore = asyncio.Semaphore(config.ARTICLE_CONCURRENCY)

    # Create a helper function to download a single article with Semaphore restriction
    async def fetch_one(article: dict[str, Any]) -> dict[str, Any] | None:
        async with semaphore:
            return await fetch_article_text(session, article)

    results = await asyncio.gather(*(fetch_one(article) for article in article_summaries))
    return [article for article in results if article is not None]


def main() -> None:
    # Execute run() in a new separate event loop.
    data = asyncio.run(run())
    config.OUTPUT_FILE.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(f"Wrote {config.OUTPUT_FILE}")
    print(json.dumps(data["counts"], indent=2))


if __name__ == "__main__":
    main()
