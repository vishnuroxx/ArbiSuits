# Scraper

The scraper collects recent SEC filings and Yahoo Finance news for the configured tickers, extracts readable text, keeps records that match legal keywords, and writes the result to `scraper_output.json`.

## Files

- `scraper_config.py`: editable settings such as tickers, SEC forms, keywords, timeouts, limits, and output path.
- `sources.py`: functions that fetch SEC data, fetch Yahoo Finance news, download article pages, clean text, and find keyword matches.
- `scraper.py`: the main pipeline. It runs the fetchers, filters results, builds the final dictionary, and writes the JSON file.

## How to Run

Create `.env` in the project root:

```env
SEC_EMAIL=your-email@example.com
```

Run the scraper:

```bash
python -m scraper.scraper
```

The SEC requires a user agent with contact information. `SEC_EMAIL` is used for that header.

## Main Flow

1. `main()` starts the scraper by running `run()`.
2. `run()` creates SEC headers with `load_sec_headers()`.
3. `run()` creates one shared `aiohttp.ClientSession` for network requests.
4. SEC filing tasks and Yahoo Finance news tasks are started in parallel with `asyncio.gather()`.
5. SEC results are flattened from batches into one `sec_filings` list.
6. Yahoo news links are deduplicated with `unique_articles()`.
7. `fetch_articles()` downloads each unique news page and extracts article text.
8. `keep_keyword_hits()` filters SEC filings and articles to keep only records whose title or text matches `KEYWORDS`.
9. The final result is written to `scraper_output.json`.

## SEC Pipeline

`fetch_sec_filings()` handles SEC data for one ticker.

It does this:

1. Waits for `SecThrottle` so SEC requests stay within the configured rate limit.
2. Calls the SEC submissions endpoint for the company CIK.
3. Reads recent filings from the SEC response.
4. Keeps only forms listed in `SEC_FORMS`.
5. Builds the filing document URL.
6. Downloads the document with `fetch_sec_document_text()`.
7. Extracts readable text with `extract_readable_text()`.
8. Stores the filing metadata, matched keywords, saved text, and keyword snippet.

`truncate_text_around_keyword()` limits the saved text size. If a keyword exists, it keeps the text window near the first keyword match. If no keyword exists, it keeps the start of the text.

## News Pipeline

`fetch_yahoo_news()` gets Yahoo Finance news summaries for one ticker.

Each summary includes basic metadata such as title, publisher, publish time, and URL. The scraper does not trust summaries as final evidence, so it later visits each article URL.

`fetch_articles()` downloads article pages with a semaphore. The semaphore limits how many article pages are fetched at the same time, using `ARTICLE_CONCURRENCY`.

`fetch_article_text()` handles one article page:

1. Downloads the HTML page.
2. Rejects blocked or failed HTTP responses.
3. Extracts the page title and useful paragraphs with `extract_title_and_paragraphs()`.
4. Joins the paragraphs into article text.
5. Saves matched keywords, truncated text, keyword snippet, and paragraph count.

## Keyword Matching

`KEYWORDS` comes from `scraper_config.py`.

`KEYWORD_RE` turns those keywords into one reusable regular expression. The scraper uses it to:

- check whether a title or text contains a keyword with `has_keyword()`;
- list matched keywords with `find_matched_keywords()`;
- create a short keyword-centered snippet with `extract_keyword_snippet()`.

## Output

The output file is `scraper_output.json`.

It contains:

- `generated_at`: when the file was created.
- `keywords`: keywords used for filtering.
- `targets`: ticker to CIK mapping used for the run.
- `sec_forms`: SEC forms included in the run.
- `counts`: summary counts for fetched and matched records.
- `sec_filings`: all fetched SEC filing records before keyword filtering.
- `legal_sec_filings`: SEC filings that matched the keyword filter.
- `legal_news`: news articles that matched the keyword filter.
- `legal_records`: combined matched SEC filings and matched news articles.

## Main Settings

Edit `scraper/scraper_config.py` to change scraper behavior.

- `TARGETS`: tickers and SEC CIKs to scrape.
- `KEYWORDS`: legal keywords used for matching.
- `SEC_FORMS`: SEC filing forms to keep.
- `SEC_FILING_LIMIT_PER_TICKER`: maximum SEC filings saved per ticker.
- `SEC_TEXT_MAX_CHARS`: maximum SEC text saved per record.
- `NEWS_LIMIT_PER_TICKER`: maximum Yahoo news summaries read per ticker.
- `ARTICLE_CONCURRENCY`: maximum article downloads running at once.
- `ARTICLE_TEXT_MAX_CHARS`: maximum article text saved per record.
- `KEYWORD_CONTEXT_CHARS`: characters kept before and after a keyword in snippets.
- `OUTPUT_FILE`: where the JSON result is written.
