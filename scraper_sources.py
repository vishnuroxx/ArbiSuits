import re
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from threading import Lock

import requests
import yfinance as yf
from lxml import html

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
SEC_DELAY = 0.2
NEWS_LIMIT = 3
SEC_LIMIT = 3
MAX_WORKERS = 6

_sec_lock = Lock()
_yfinance_lock = Lock()
_last_sec_request = 0.0


def clean_text(value):
    value = re.sub(r"[\u2610\u2611\u2612]", " ", value)
    value = re.sub(r"[^\S\r\n]+", " ", value)
    value = re.sub(r"\s+", " ", value)
    return value.strip()


# This function extracts readable text from an HTML/XBRL-ish document while 
# removing junk like scripts, styles, headers, footers, hidden elements, etc.
def extract_text(markup):
    if isinstance(markup, str):
        markup = markup.encode("utf-8", errors="ignore")

    tree = html.fromstring(markup) # Parses the HTML into a tree structure
    junk = (
        "//script|//style|//nav|//footer|//header|//aside|//form|"
        "//*[contains(translate(@style, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'display:none')]|"
        "//*[local-name()='header' and namespace-uri()='http://www.xbrl.org/2013/inlineXBRL']"
    )
    for node in tree.xpath(junk):
        node.drop_tree()

    title = clean_text(" ".join(tree.xpath("//title/text()")))
    article = clean_text(" ".join(tree.xpath("//article//text()")))
    body = clean_text(" ".join(tree.xpath("//body//text()")))
    return title, article or body


# Helper function to obtain SEC filings (for Concurrency)
def sec_get(url, headers):
    global _last_sec_request

    with _sec_lock:
        wait = SEC_DELAY - (time.monotonic() - _last_sec_request)
        if wait > 0:
            time.sleep(wait)
        response = requests.get(url, headers=headers, timeout=30)
        _last_sec_request = time.monotonic()

    response.raise_for_status()
    return response


# Extract SEC 8K filings using "sec_get()" helper
def fetch_sec_8ks(ticker, cik, headers, limit=SEC_LIMIT):
    try:
        url = f"https://data.sec.gov/submissions/CIK{cik}.json"
        recent = sec_get(url, headers).json()["filings"]["recent"]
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
            _, text = extract_text(sec_get(filing_url, headers).text)
            filings.append(
                {
                    "ticker": ticker,
                    "source": "sec_8k",
                    "date": filing_date,
                    "url": filing_url,
                    "text": text,
                }
            )

            if len(filings) >= limit:
                break

        return filings
    except requests.RequestException as error:
        print(f"SEC fetch failed for {ticker}: {error}")
        return []


def fetch_yfinance_urls(ticker, limit=NEWS_LIMIT):
    try:
        urls = []
        with _yfinance_lock:
            news = yf.Ticker(ticker).news or []

        # Extract "content", "url" and "preview" from yfinance for a specified ticker.
        for item in news:
            content = item.get("content") or {}
            url = (
                item.get("link")
                or content.get("canonicalUrl", {}).get("url")
                or content.get("clickThroughUrl", {}).get("url")
            )
            preview = " ".join(
                str(value)
                for value in (
                    item.get("title"),
                    item.get("summary"),
                    content.get("title"),
                    content.get("summary"),
                )
                if value
            )

            # If the "url" exists, not already seen and content contains 
            # keywords, then append to our urls output.
            if url and url not in urls and KEYWORD_RE.search(preview):
                urls.append(url)
            if len(urls) >= limit:
                break
        return urls
    except Exception as error:
        print(f"Yahoo Finance failed for {ticker}: {error}")
        return []


# Fetch the news article from the url
def fetch_article(ticker, url):
    try:
        response = requests.get(
            url,
            headers={"User-Agent": "Mozilla/5.0 ArbiSuits ingestion scraper"},
            timeout=20,
        )
        response.raise_for_status()
        title, text = extract_text(response.text)
        return {
            "ticker": ticker,
            "source": "news",
            "title": title,
            "url": url,
            "text": text,
        }
    except Exception as error:
        print(f"News article fetch failed for {url}: {error}")
        return None


# Filter items for legal related topics
def keep_legal_hits(items):
    return [
        item
        for item in items
        if KEYWORD_RE.search(item.get("title", "")) or KEYWORD_RE.search(item.get("text", ""))
    ]


# Fetch all articles relevant to a specified ticker that is legal related.
def fetch_company(ticker, cik, sec_headers):
    items = fetch_sec_8ks(ticker, cik, sec_headers)
    with ThreadPoolExecutor(max_workers=NEWS_LIMIT) as executor:
        futures = [executor.submit(fetch_article, ticker, url) for url in fetch_yfinance_urls(ticker)]
        for future in as_completed(futures):
            article = future.result()
            if article:
                items.append(article)
    return ticker, len(items), keep_legal_hits(items)


def fetch_all(sec_headers):
    raw_count = 0
    matched = []

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = [
            executor.submit(fetch_company, ticker, cik, sec_headers)
            for ticker, cik in COMPANIES.items()
        ]

        for future in as_completed(futures):
            ticker, item_count, hits = future.result()
            print(f"{ticker}: {item_count} fetched, {len(hits)} matched")
            raw_count += item_count
            matched.extend(hits)

    return raw_count, matched
