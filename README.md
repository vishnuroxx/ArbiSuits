# ArbiSuits
> A planned AI-assisted legal arbitrage research platform for retail investors.
---
## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Introduction](#2-introduction)
3. [About](#3-about)
   - 3.1 [Motivation](#motivation)
   - 3.2 [Aim](#aim)
   - 3.3 [User Stories](#user-stories)
4. [Core Features](#4-core-features)
   - 4.1 [Real-Time Ingestion Engine](#41-real-time-ingestion-engine)
   - 4.2 [Backtesting & Intrinsic Valuation Engine](#42-backtesting--intrinsic-valuation-engine)
   - 4.3 [Arbi-Score Dashboard](#43-arbi-score-dashboard)
   - 4.4 [Portfolio Analysis](#44-portfolio-analysis)
   - 4.5 [Predictive LLM (RAG)](#45-predictive-llm-rag)
   - 4.6 [Discord/Telegram Bot](#46-discordtelegram-bot)
5. [Tech Stack](#5-tech-stack)
6. [Planned Architecture](#6-planned-architecture)
7. [Timeline](#7-timeline)
   - 7.1 [Milestone 1](#71-milestone-1)
   - 7.2 [Milestone 2](#72-milestone-2)
   - 7.3 [Milestone 3](#73-milestone-3)
8. [Conclusion](#8-conclusion)

---

## 1. Project Overview

ArbiSuits is an intelligent data pipeline and portfolio dashboard designed to uncover mispriced, undervalued assets using mathematics, data science and large language models (LLMs). 

When companies experience sharp price drops driven by litigation, sanctions, regulatory disclosures, or geopolitical news, markets frequently overestimate the actual financial damage, creating exploitable mispricings that most retail investors lack the tools to identify

ArbiSuits identifies these unique opportunities by automatically ingesting real-time legal filings and financial news. An LLM-powered pipeline parses legal documents and contrasts a company’s predicted litigation distress risk against its intrinsic value using established Graham and Buffett value principles.

---

## 2. Introduction

Team Number: 6992

Targeted Level of Achievement: Apollo 11

---

## 3. About

### Motivation

A value investing approach towards securities involves painstaking manual analysis of years worth of financial news and statements to identify a small-basket of stocks that are possibly undervalued under prevailing market sentiments and conditions. Notable, many bargain opportunities arise from short-term market overreactions due to temporary situations such as legal sanctions, geo-political tensions and unfavourability from bad PR. Finding these events requires a constant and meticulous scavenge across the internet. Due to the sheer volume of information to be processed and sparsity of opportunities, value bargains are easy to overlook or wrongly assess.

### Aim

ArbiSuits aims to offload the heavy lifting of information processing and quantitative analysis from the retail investor through a preliminary analysis of identified potential bargain opportunities. It will notify investors whenever such opportunities arise so that the retail investor can divert more of his attention towards qualitative analysis.

Beyond discovery, the platform also helps investors actively manage existing positions by identifying sell signals and monitoring portfolio-level risk.

The long-term goal is not to replace investor judgement, but to give retail investors a structured research tool for identifying and understanding value bargain opportunities more quickly and consistently.

### User Stories

Retail investors → Ordinary individual people who invest their own personal money in financial markets.

- As a retail investor, I lack the time and knowledge required to thoroughly peruse financial, legal and news records to identify opportunities and scrutinise these companies.

- As a retail investor, I want to receive an alert when a stock's price drop significantly below its Earnings Power Value (EPV), so that I can identify potential buying opportunities as 
they happen.

- As a retail investor, I wish to understand the prevailing sentiments and news about these potential bargain opportunities to qualitatively judge the seriousness of the event and to verify the buy signals.

- As a retail investor, I want to see a company's intrinsic value calculated using conservative value investing principles, so that I can determine whether the current price offers a genuine margin of safety.

- As a retail investor, I want to set my own risk threshold for alerts, so that I only get notified about opportunities that match my personal investment criteria.

- As a retail investor, I want to receive alerts directly on Discord or Telegram, so that I am notified wherever I already spend my time without needing to check a dashboard constantly.

- As a retail investor with no legal background, I want a plain-language summary of what a company's legal filing actually means, so that I can understand the real risk without reading dense court documents myself.

- As a retail investor, I want to see the Arbi-Score — a clear visual showing the gap between a stock's price drop and its actual financial exposure — so that I can quickly judge whether the market has overreacted.

- As a retail investor, I want the Arbi-Score model to be explainable so that I can be confident in the calculations and justifications.


---

## 4. Core Features

### 4.1 Real-Time Ingestion Engine

This data pipeline acts as the foundational extraction engine for ArbiSuits, continuously monitoring SEC 8-K filings and financial news APIs to identify temporary market distress events. The scraper filters live data against targeted keywords and returns cleaned LLM-ready Markdown. It outputs flagged stock tickers that are potentially mispriced by the market due to geopolitical and legal reasons.

![Ingestion Pipeline](./public/ingestionPipeline.drawio.png)

Screening Concepts Utilised:

**1. Price Dislocation**
```bash
current_price = latest close
low_52w = min(close over 1 year)
distance_from_52w_low = (current_price - low_52w) / low_52w
drawdown_30d = (current_price - close_22_trading_days_ago) / close_22_trading_days_ago
drawdown_5d = (current_price - close_6_trading_days_ago) / close_6_trading_days_ago
volume_ratio_30d = latest_volume / mean(last_30_volumes)

price_screen_pass =
  distance_from_52w_low <= max_distance_from_52w_low
  OR drawdown_30d <= -min_30d_drawdown
  OR drawdown_5d <= -min_5d_drawdown
```
This concept checks whether the stock is trading near recent lows or has sold off sharply. It is the screener's primary opportunity signal.

**2. Event Trigger**
```bash
score = min(1.0, 0.15 + 0.12 * number_of_event_records + 0.15 * number_of_sources
                       + 0.08 * number_of_strict_keywords_matched)
```
This concept checks whether price distress is accompanied by unfavorable legal, regulatory, operational, or reputational evidence. It boosts candidates but does not replace valuation work.

---

### 4.2 Backtesting & Intrinsic Valuation Engine

Based on the flagged stock tickets from the ingestion engine, the model will analyse the companies’ financial reports and quantify and perform validations checks including determining its Earnings Power Value(EPV), Enterprise Value(EV) and Margin of Safety. This model aims to employ complex mathematical and probabilistic modelling to calculate companies’ intrinsic values. The model also aims to be Explainable through providing the intermediary values and formulas to present to the investor.

View this [pdf](https://drive.google.com/file/d/17o2slqp2dkeQmchIDDFR6bdqrL4SjKaa/view) to learn about the math behind this backtester.

---

### 4.3 Arbi-Score Dashboard

The dashboard displays metrics calculated by the backtesting model and cleanly represents data visually so that retail investors can get an intuitive understanding of a company’s financial health and can perform manual verification through the Explainable Model feature. Additionally, investors can easily peruse news summaries of these companies to get a quick understanding on prevailing sentiments and events surrounding them.

**List of Things the Dashboard will Display:**

1. Mispricing Score (own custom metric)
2. Intrinsic Value vs Market Price
3. Watchlist
4. Portfolio Value (daily P&L, current price, % change)
5. Mispricing Score History Chart (score over time)
6. News and Sentiment Feed
7. Alerts and Triggers (Telegram / Discord Bot will eventually use this)
8. Opportunity Scanner (screener filtered by mispricing score)

---

### 4.4 Portfolio Analysis

Helps data-driven investors continuously monitor and evaluate their targeted assets to avoid fundamentally flawed value traps. By tracking the ongoing financial health, price movement, legal exposure, and news sentiment of portfolio holdings, ArbiSuits can highlight when an existing position no longer matches the investor's original thesis. Rather than only finding new opportunities, this feature helps investors manage positions after purchase by continuously asking whether each stock still deserves to remain in the portfolio.

---

### 4.5 Predictive LLM (RAG)

Operating as the core legal intelligence module, this LangChain RAG pipeline evaluates unstructured SEC PDFs against historical case data stored in a Pinecone vector database. By cross-referencing the raw ingestion data, the AI mathematically predicts the actual risk of litigation distress. This system instantly translates complex, dense legal threats into concise, bullet point summaries, giving retail investors immediate clarity on a company's specific liability clauses.

![Predictive LLM RAG](./public/predictiveLLM.drawio.png)

---

### 4.6 Discord/Telegram Bot

An automated alert system that pushes real-time notifications to users the moment market panic creates a lucrative entry point. When a company's stock drop unfairly exceeds its calculated maximum probable legal liability and breaches user-defined risk thresholds, the bot fires off a high-confidence bargain alert. This ensures retail investors never miss a fleeting legal arbitrage opportunity while away from their monitors.

---

## 5. Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI, Redis |
| Frontend | React.js, Tailwind CSS |
| AI & LLM | LangChain, LangGraph, OpenAI API, TinyFish API |
| Databases | PostgreSQL, Pinecone |
| Infrastructure | Docker, GitHub Actions, Vercel (frontend), Render (backend) |

---

## 6. Planned Architecture

![Architecture](./public/architecture.png)

### Database Schema (Planned)

#### `stocks`

| Column | Type / Notes |
|---|---|
| `id` | integer, primary key |
| `ticker` | text, e.g. `AAPL` |
| `company_name` | text |
| `sector` | text |
| `description` | text |
| `last_screened` | timestamp |

#### `analyses`

| Column | Type / Notes |
|---|---|
| `id` | integer, primary key |
| `stock_id` | integer, links to `stocks` table |
| `analysed_at` | timestamp |
| `settings` | JSON, stores model parameters |
| `EPV` | bigint |
| `EV` | bigint |
| `ROIC` | float |
| `OROIC` | float |
| `margin_of_safety` | float |
| `EPV_note` | text |
| `EV_note` | text |
| `ROIC_note` | text |
| `OROIC_note` | text |
| `margin_of_safety_note` | text |
| `current_market_cap` | bigint |
| `estimated_intangibles` | bigint |
| `average_interest_expense` | bigint |
| `average_EBIT` | bigint |
| `average_debt` | bigint |
| `prevailing_debt` | bigint |
| `adjusted_assets` | bigint |
| `prevailing_investment_capital` | bigint |
| `total_liabilities` | bigint |
| `prevailing_equity` | bigint |
| `prevailing_cash` | bigint |
| `owners_earnings` | bigint |
| `maintenance_capex` | bigint |
| `estimated_reproduction_value` | bigint |
| `market_value` | bigint |
| `sufficient_current_ratio_pass` | boolean |
| `sufficient_current_ratio_value` | float |
| `reasonable_PE_ratio_pass` | boolean |
| `reasonable_PE_ratio_value` | float |
| `conservatively_financed_pass` | boolean |
| `conservatively_financed_value` | float |
| `no_losses_pass` | boolean |
| `consistent_growth_pass` | boolean |
| `consistent_growth_value` | float |
| `buy_signal` | boolean |

#### `news`

| Column | Type / Notes |
|---|---|
| `id` | integer, primary key |
| `stock_id` | integer, links to `stocks` table |
| `headline` | text |
| `source` | text |
| `published_at` | timestamp |
| `sentiment_score` | float |
| `ai_summary` | text |

#### `portfolio`

| Column | Type / Notes |
|---|---|
| `id` | integer, primary key |
| `ticker` | text |
| `shares` | float |
| `purchase_price` | float |
| `purchase_date` | timestamp |
| `category` | text, e.g. Commercial, Metals, Index, Technology |

#### `portfolio_evaluations`

| Column | Type / Notes |
|---|---|
| `id` | integer, primary key |
| `portfolio_id` | integer, links to `portfolio` |
| `evaluated_at` | timestamp |
| `EPV_at_purchase` | float |
| `current_EPV` | float |
| `breakdown` | text |
| `assessment` | text, e.g. hold, sell, add |

---

## 7. Timeline

### 7.1 Milestone 1 — Technical Proof of Concept

Build the base data pipeline with backend and frontend integration.

- Implement a Python backend that discovers a market universe, screens for price distress, and pulls SEC 8-K filings and financial news for shortlisted companies.
- Connect the Next.js frontend to the backend.

### 7.2 Milestone 2 — Prototype

Build the LLM processing and dynamic scoring prototype.

- Make the LangChain RAG pipeline operational for extracting liability clauses and estimating maximum probable fine.
- Render live Safety Scores and AI-generated bullet summaries in the dashboard.
- Merge extracted legal data with real-time financial APIs for a more complete risk view.

### 7.3 Milestone 3 — Extension

- Integrate a backtesting engine to validate Arbi-Score behaviour against historical legal events.
- Add an intrinsic valuation engine using historical financial APIs.
- Add a Discord or Telegram notification bot for high-confidence bargain alerts based on risk thresholds and news.

---

## 8. Conclusion

ArbiSuits is an Apollo 11 targeted NUS Orbital project exploring the intersection of financial analysis, news investigation and AI-assisted research. By combining legal filing ingestion, LLM-powered summarisation, and a focused investment dashboard, the project aims to make legal arbitrage research more accessible to retail investors.
