"""Developer-editable scraper settings."""

from __future__ import annotations

from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
OUTPUT_FILE = PROJECT_ROOT / "scraper_output.json"

TARGETS = {
    "JNJ": "0000200406",
    "PFE": "0000078003",
    "MRK": "0000310158",
    "LLY": "0000059478",
    "ABBV": "0001551152",
    "BMY": "0000014272",
    "AMGN": "0000318154",
    "GILD": "0000882095",
    "REGN": "0000872589",
    "VRTX": "0000875320",
}

KEYWORDS = (
    "legal proceeding",
    "legal proceedings",
    "litigation",
    "lawsuit",
    "sued",
    "settlement",
    "sanction",
    "regulatory",
    "investigation",
    "subpoena",
    "consent decree",
    "warning letter",
    "patent",
    "antitrust",
    "product liability",
    "court",
    "complaint",
    "fda",
    "doj",
    "ftc",
)

SEC_SUBMISSIONS_URL = "https://data.sec.gov/submissions/CIK{cik}.json"
SEC_ARCHIVE_URL = "https://www.sec.gov/Archives/edgar/data/{cik}/{accession}/{doc}"
SEC_USER_AGENT_NAME = "ArbiSuits scraper"
SEC_RATE_LIMIT_PER_SECOND = 10
SEC_FORMS = ("8-K", "10-K", "10-Q")
SEC_FILING_LIMIT_PER_TICKER = 6
SEC_TEXT_MAX_CHARS = 30000

NEWS_LIMIT_PER_TICKER = 5
YAHOO_TIMEOUT_SECONDS = 15

HTTP_TIMEOUT_SECONDS = 30
HTTP_MAX_FIELD_SIZE = 32768
ARTICLE_TIMEOUT_SECONDS = 10
ARTICLE_CONCURRENCY = 10
ARTICLE_MIN_PARAGRAPH_CHARS = 40
ARTICLE_TEXT_MAX_CHARS = 20000
KEYWORD_CONTEXT_CHARS = 350

BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}
