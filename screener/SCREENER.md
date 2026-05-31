# ArbiSuits Screener

## How To Run

1. Install the project dependencies from the repository root:

```bash
pip install -r requirements.txt
```

2. Create a `.env` file in the repository root:

```env
SEC_EMAIL=your-email@example.com
```

The SEC requires a user agent with contact information. `SEC_EMAIL` is used only for that request header.

3. Run the screener from the repository root:

```bash
python -m screener.screener
```

4. Read the generated output:

```text
screener/screener_output.json
```

The output contains matched legal records, scored candidate tickers, basic financial checks, and cleaned Markdown evidence for downstream LLM processing.

## How It Works

1. `screener.py` loads `screener_config.json`.
2. It compiles the legal keyword regex once.
3. It starts SEC 8-K fetching and Yahoo Finance news-summary fetching concurrently.
4. SEC requests are throttled so the screener stays under the configured SEC request rate.
5. Yahoo news is short-circuited at the title/summary level. Article pages are downloaded only when a summary already matches a keyword.
6. HTML from SEC filings and articles is cleaned by removing scripts, navigation, forms, footer/header blocks, cookie notices, ads, and subscription modals.
7. Tickers with no legal evidence are dropped before financial data is fetched.
8. Financial data is fetched only for flagged tickers.
9. Mounted concepts in `screener_config.json` score each ticker.
10. Candidates below `min_score` are removed, then the remaining candidates are sorted by score.

## Files

- `screener.py`: main async pipeline and JSON output writer.
- `sources.py`: SEC/Yahoo ingestion, HTML cleaning, keyword helpers, and financial field extraction.
- `concepts.py`: small modular scoring checks.
- `screener_config.json`: tickers, keywords, API limits, output path, enabled concept weights, and score threshold.

## Current Concepts

The screener intentionally implements only the first three useful checks. The goal is to keep the frontline filter fast and explainable.

### 1. Event Trigger

Checks whether a ticker has recent legal, regulatory, sanction, settlement, investigation, or supply-chain evidence from SEC 8-K filings or Yahoo Finance news.

This is the main filter. If no legal event is detected, the ticker is not scored further.

### 2. Margin Of Safety

Uses free-cash-flow yield as a cheapness proxy:

```text
free_cash_flow_yield = free_cash_flow / market_cap
```

This is deliberately simpler than a full DCF. The downstream valuation engine can replace it later.

### 3. Value Trap Avoidance

Checks whether the company appears financially survivable:

```text
current_ratio = current_assets / current_liabilities
debt_to_equity = total_debt / total_equity
cash_flow_positive = operating_cash_flow > 0
```

These checks help avoid companies where the legal headline may be attached to an already weak business.

## Configuring Concepts

Edit `checks` in `screener_config.json`:

```json
"checks": {
  "event_trigger": 0.5,
  "margin_of_safety": 0.3,
  "value_trap": 0.2
}
```

To remove a concept, delete it from `checks`. To change its impact, change its weight.

To add a concept:

1. Add a function in `concepts.py` with this shape:

```python
def new_concept(records, financials):
    return {"score": 0.0}
```

2. Add it to `CONCEPTS` in `concepts.py`.
3. Add its weight to `checks` in `screener_config.json`.

## Performance Notes

- SEC filings and Yahoo summaries are fetched concurrently with `asyncio`.
- SEC document fetches use a shared throttle.
- The keyword regex is compiled once per run.
- Yahoo article bodies are downloaded only after title/summary keyword matches.
- Financial data is fetched only for tickers that already have legal evidence.
- `yfinance` cache is stored under `screener/.cache/`, which is ignored from git by the root `.gitignore`.

## Output Shape

`screener_output.json` contains:

- `generated_at`: UTC timestamp.
- `targets`: ticker-to-CIK mapping used for the run.
- `keywords`: keyword list used for matching.
- `checks`: enabled concept weights.
- `counts`: summary counts.
- `candidates`: ranked ticker opportunities.
- `legal_records`: all matched SEC/news evidence.

## Disclaimer

This is an educational screening tool. It does not provide financial or legal advice.
