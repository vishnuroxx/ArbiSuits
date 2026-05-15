import json
import os
import re
import time

import requests
import yfinance as yf
from dotenv import load_dotenv
from tinyfish import TinyFish

load_dotenv()

SEC_EMAIL = os.getenv("SEC_EMAIL")
TINYFISH_API_KEY = os.getenv("TINYFISH_API_KEY")

COMPANIES = {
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

KEYWORDS = ["litigation", "lawsuit", "sanction", "sued", "settlement"]
KEYWORD_RE = re.compile("|".join(KEYWORDS), re.IGNORECASE)
HEADERS = {"User-Agent": f"ArbiSuits ingestion scraper {SEC_EMAIL}"}
SEC_DELAY = 0.2

# Fetch SEC 8K filings directly from free public sources.
def fetch_sec_8ks(ticker, cik, limit=3):
    url = f"https://data.sec.gov/submissions/CIK{cik}.json"
    response = requests.get(url, headers=HEADERS, timeout=30)
    time.sleep(SEC_DELAY) # Add delay to avoiding hitting max queries
    # If the server throws an error status, raise an exception instead of proceeding to scrape an error page
    response.raise_for_status() 

    recent = response.json()["filings"]["recent"]
    filings = []

    for form, accession, doc, filing_date in zip(
        recent["form"],
        recent["accessionNumber"],
        recent["primaryDocument"],
        recent["filingDate"],
    ):
        if form != "8-K":
            continue

        filing_url = (
            f"https://www.sec.gov/Archives/edgar/data/"
            f"{int(cik)}/{accession.replace('-', '')}/{doc}"
        )
        filing = requests.get(filing_url, headers=HEADERS, timeout=30)
        time.sleep(SEC_DELAY)
        filing.raise_for_status()

        filings.append(
            {
                "ticker": ticker,
                "source": "sec_8k",
                "date": filing_date,
                "url": filing_url,
                "text": filing.text,
            }
        )

        if len(filings) >= limit:
            break

    return filings

# Returns at most "limit" number of URLs for a specified stock ticker
def fetch_yfinance_urls(ticker, limit=3):
    urls = []
    for item in yf.Ticker(ticker).news or []:
        content = item.get("content") or {}
        # Dig deeper for URL, CanonicalURL or ClickThroughURL
        url = item.get("link")
        url = url or content.get("canonicalUrl", {}).get("url")
        url = url or content.get("clickThroughUrl", {}).get("url")

        if url and url not in urls:
            urls.append(url)

        if len(urls) >= limit:
            break

    return urls

# Utilisie TinyFish API to perform web scraping for a specified stock ticker.
def fetch_news_text(ticker, urls):
    if not urls:
        return []

    client = TinyFish(api_key=TINYFISH_API_KEY)
    response = client.fetch.get_contents(urls=urls[:10], format="markdown")

    return [
        {
            "ticker": ticker,
            "source": "tinyfish_news",
            "title": page.title,
            "url": page.url,
            "text": page.text or "",
        }
        for page in response.results
    ]

# Utilise Regex search to filter out news that does not contain specific keywords.
def keep_legal_hits(items):
    return [
        item
        for item in items
        if KEYWORD_RE.search(item.get("title", "")) or KEYWORD_RE.search(item.get("text", ""))
    ]

def main():
    if not SEC_EMAIL:
        raise RuntimeError("SEC_EMAIL is missing from .env")
    if not TINYFISH_API_KEY:
        raise RuntimeError("TINYFISH_API_KEY is missing from .env")

    output = []

    for ticker, cik in COMPANIES.items():
        print(f"Processing {ticker}")
        items = fetch_sec_8ks(ticker, cik)
        items += fetch_news_text(ticker, fetch_yfinance_urls(ticker))
        output.extend(keep_legal_hits(items))

    # Save scrapped data into scraper_output.json
    with open("scraper_output.json", "w", encoding="utf-8") as file:
        json.dump(output, file, indent=2)

    print(f"Saved {len(output)} records to scraper_output.json")


if __name__ == "__main__":
    main()
