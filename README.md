# ArbiSuits

ArbiSuits is an NUS Orbital project exploring legal-arbitrage signals in public equities.

The goal is to identify stocks that may be undervalued after legal or regulatory news by comparing market reaction against company fundamentals, legal-risk context, and intrinsic value.

## Current Scope

This repository currently contains early Python prototypes:

- `scraper/` - configurable scraping pipeline for SEC filings and Yahoo Finance news.
- `orbitalBacktesting.py` - experiments with fundamental stock analysis using Financial Modeling Prep data.

This is a proof of concept, not a production system yet.

## Planned Product

ArbiSuits will eventually include:

- A Python/FastAPI backend for data ingestion and analysis.
- A Next.js dashboard for highlighted stock opportunities.
- A legal-risk RAG pipeline using OpenAI, LangChain, and Pinecone.
- A valuation and underperformance scoring engine.
- Optional Discord/Telegram alerts for high-confidence signals.

## Tech Stack

Current:

- Python
- `aiohttp`
- `lxml`
- `yfinance`
- `python-dotenv`

Planned:

- FastAPI
- PostgreSQL
- LangChain
- Pinecone
- OpenAI API
- Next.js
- Tailwind CSS

## Setup

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the project root:

```env
SEC_EMAIL=your-email@example.com
FMP_APIKEY=your_fmp_api_key
```

`SEC_EMAIL` is required for SEC EDGAR requests.

Run the scraper:

```bash
python -m scraper.scraper
```

The scraper writes output to:

```text
scraper_output.json
```

## Roadmap

### Milestone 1: Proof of Concept

- Scrape SEC filings and financial news for a small company universe.
- Clean and store matched legal/news records.
- Build a basic stock-analysis score.
- Create a simple dashboard prototype.

### Milestone 2: Prototype

- Add persistent storage.
- Improve scraping reliability and deduplication.
- Add legal-risk classification.
- Integrate an LLM/RAG pipeline for legal-event summaries.

### Milestone 3: Extended System

- Add intrinsic valuation.
- Add backtesting.
- Add real-time alerts.
- Deploy backend and frontend.

## Notes

- Do not commit `.env` or API keys.
- Treat scraper output as raw evidence, not final analysis.
- Use deterministic financial scoring before asking an LLM to explain results.

## Disclaimer

This is an educational project and does not provide financial or legal advice.
