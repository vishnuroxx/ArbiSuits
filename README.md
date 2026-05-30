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

Financial Concepts Utilised:

**1. Event Trigger**
```bash
score = min(1.0, 0.25 + 0.12 * number_of_legal_records + 0.15 * number_of_sources
                       + 0.08 * number_of_strict_keywords_matched)
```
This concept checks whether the ticker has legal or regulatory evidence from the ingestion scanner. The score increases when the number of legal records found increase, whether evidence came from multiple sources and whether strict legal keywords appeared, allowing us to filter relevant tickers out.

**2. Margin of Safety**
```bash
free_cash_flow_yield = free_cash_flow / market_cap
score = min(1.0, max(0.0, free_cash_flow_yield / 0.08))
```
This concept checks whether the stock looks cheap relative to its free cash flow.  It tells us whether the company may have valuation upside or downside protection.

A higher free cash flow yield means the company is producing more cash relative to its market value, which can indicate a better margin of safety.

**3. Value Trap**
```bash
current_ratio      = current_assets / current_liabilities
debt_to_equity     = total_debt / total_equity

current_ratio_ok   = current_ratio >= 1.0
debt_to_equity_ok  = debt_to_equity <= 1.5
cash_flow_positive = operating_cash_flow > 0

score = number_of_passed_checks / 3
```
Checks whether the company is financially survivable. A company can look cheap because of a lawsuit or regulatory issue, but if it has weak liquidity, high debt, or negative operating cash flow, the downside risk may be much higher, signalling to us to avoid it.

---

### 4.2 Backtesting & Intrinsic Valuation Engine

Based on the flagged stock tickets from the ingestion engine, the model will analyse the companies’ financial reports and quantify and perform validations checks including determining its Earnings Power Value(EPV), Enterprise Value(EV) and Margin of Safety. This model aims to employ complex mathematical and probabilistic modelling to calculate companies’ intrinsic values. The model also aims to be Explainable through providing the intermediary values and formulas to present to the investor.

View this pdf to learn about the math behind this backtester. *(to be updated)*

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

Helps data-driven investors continuously monitor and evaluate their targeted assets to avoid fundamentally flawed value traps. By tracking the ongoing financial...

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

![Architecture](./public/architecture.drawio.png)

---

## 7. Timeline

### 7.1 Milestone 1 — Technical Proof of Concept

Build the base data pipeline with backend and frontend integration.

- Implement a Python backend that pulls SEC 8-K filings and financial news for 10 target companies from the S&P Pharmaceuticals index.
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