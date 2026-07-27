# ArbiSuits
> ArbiSuits helps retail investors find undervalued stocks that the market has mispriced after legal, regulatory or geopolitical shocks.

![ArbiSuits landing page](./public/dashboard.png)

---
## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Introduction](#2-introduction)
3. [About](#3-about)
   - 3.1 [Motivation](#motivation)
   - 3.2 [Aim](#aim)
   - 3.3 [User Stories](#user-stories)
   - 3.4 [Background](#background)
4. [Core Features](#4-core-features)
   - 4.1 [Real-Time Ingestion Engine](#41-real-time-ingestion-engine)
   - 4.2 [Backtesting & Intrinsic Valuation Engine](#42-backtesting--intrinsic-valuation-engine)
   - 4.3 [Arbi-Score Dashboard](#43-arbi-score-dashboard)
   - 4.4 [Authentication & Access Control](#44-authentication--access-control)
5. [Tech Stack](#5-tech-stack)
6. [Architecture & Database Schema](#6-architecture--database-schema)
   - 6.1 [Architecture](#61-architecture)
   - 6.2 [Database Schema](#62-database-schema)
   - 6.3 [Entity-Relationship Diagram](#63-entity-relationship-diagram)
   - 6.4 [API Reference](#64-api-reference)
   - 6.5 [Request Flow](#65-request-flow)
7. [Testing & Quality Assurance](#7-testing--quality-assurance)
   - 7.1 [Coverage](#71-coverage)
   - 7.2 [Tooling](#72-tooling)
   - 7.3 [Running the Tests](#73-running-the-tests)
8. [Bugs and Fixes](#8-bugs-and-fixes)
9. [Timeline](#9-timeline)
   - 9.1 [Milestone 1](#91-milestone-1)
   - 9.2 [Milestone 2](#92-milestone-2)
   - 9.3 [Milestone 3](#93-milestone-3)
10. [Software Engineering Practices](#10-software-engineering-practices)
11. [Conclusion](#11-conclusion)

---

## 1. Project Overview

ArbiSuits is an intelligent data pipeline and research dashboard designed to uncover mispriced, undervalued assets.

When companies experience sharp price drops driven by litigation, sanctions, regulatory disclosures, or geopolitical news, markets frequently overestimate the actual financial damage. That overreaction creates exploitable mispricings that most retail investors lack the tools to identify.

ArbiSuits identifies these opportunities by:

- automatically ingesting real-time legal filings and financial news,
- screening for stocks in temporary distress, and
- valuing each candidate against its intrinsic worth using established Graham and Buffett value principles.

A legal-intelligence module powered by large language models is a future direction. The idea is to read filings and explain litigation risk in plain language.

---

## 2. Introduction

Team Number: 6992

Targeted Level of Achievement: Apollo 11

---

## 3. About

### Motivation

A value investing approach towards securities involves painstaking manual analysis of years worth of financial news and statements to identify a small basket of stocks that are possibly undervalued under prevailing market sentiments and conditions.

Notably, many bargain opportunities arise from short-term market overreactions due to temporary situations such as legal sanctions, geo-political tensions and unfavourability from bad PR. Finding these events requires a constant and meticulous scavenge across the internet.

Due to the sheer volume of information to be processed and the sparsity of opportunities, value bargains are easy to overlook or wrongly assess.

### Aim

ArbiSuits aims to offload the heavy lifting of information processing and quantitative analysis from the retail investor through a preliminary analysis of identified potential bargain opportunities. It will notify investors whenever such opportunities arise so that the retail investor can divert more of his attention towards qualitative analysis.

Beyond discovery, the platform also helps investors actively manage existing positions by identifying sell signals and monitoring portfolio-level risk.

The long-term goal is not to replace investor judgement. It is to give retail investors a structured research tool for identifying and understanding value bargain opportunities more quickly and consistently.

### User Stories

Retail investors are ordinary individual people who invest their own personal money in financial markets.

- As a retail investor, I lack the time and knowledge required to thoroughly peruse financial, legal and news records to identify opportunities and scrutinise these companies.

- As a retail investor, I want to receive an alert when a stock's price drops significantly below its Earnings Power Value (EPV), so that I can identify potential buying opportunities as they happen.

- As a retail investor, I wish to understand the prevailing sentiments and news about these potential bargain opportunities to qualitatively judge the seriousness of the event and to verify the buy signals.

- As a retail investor, I want to see a company's intrinsic value calculated using conservative value investing principles, so that I can determine whether the current price offers a genuine margin of safety.

- As a retail investor, I want to set my own risk threshold for alerts, so that I only get notified about opportunities that match my personal investment criteria.

- As a retail investor, I want to receive alerts directly on Discord or Telegram, so that I am notified wherever I already spend my time without needing to check a dashboard constantly.

- As a retail investor with no legal background, I want a plain-language summary of what a company's legal filing actually means, so that I can understand the real risk without reading dense court documents myself.

- As a retail investor, I want to see the Arbi-Score, a clear visual showing the gap between a stock's price drop and its actual financial exposure, so that I can quickly judge whether the market has overreacted.

- As a retail investor, I want the Arbi-Score model to be explainable so that I can be confident in the calculations and justifications.

### Background

ArbiSuits sits on top of a fairly old idea. Value investing, in the Graham and Buffett tradition, treats a share as a claim on a real business, and that business has an intrinsic worth you can estimate from its financials. When the market price sits well below that worth, the difference is your margin of safety: the room you have to be wrong and still not lose money.

The hard part in practice is two-fold:

1. Estimating intrinsic value takes real work.
2. Genuine bargains are rare, so you have to look at a lot of companies to find a few worth buying.

ArbiSuits attacks both ends. The screener narrows thousands of listed companies down to a handful that have sold off hard, and the valuation engine does the conservative intrinsic-value maths on each survivor.

The specific angle is legal and regulatory shocks. When a lawsuit, an investigation, a recall or a sanction hits the news, the share price often falls by far more than the eventual financial damage turns out to be, because fear is easier to price than a court outcome. Those over-reactions are where the bargains hide.

---

## 4. Core Features

### 4.1 Real-Time Ingestion Engine

> **Note:** ArbiSuits currently has two screeners. The event-driven engine described in this section is built but not wired into the pipeline yet. The one that actually runs is the simpler fundamentals screener in `backend/screener/experimental/screener.py`: a Yahoo Finance equity query for NYSE-listed companies with market cap above $1B, ROE above 12%, P/E at most 30, gross margin above 30% and a dividend yield above 2%, ranked by gross margin. Its output is what the orchestrator values and stores. The two answer different questions (quality versus catalyst), so a later version may combine them.

This data pipeline acts as the foundational extraction engine for ArbiSuits. It continuously monitors SEC 8-K filings and financial news APIs to identify temporary market distress events.

The scraper filters live data against targeted keywords and returns cleaned, LLM-ready Markdown. It outputs flagged stock tickers that are potentially mispriced by the market due to geopolitical and legal reasons.

![Ingestion Pipeline](./public/ingestionPipeline.drawio.png)

The engine leans on two screening concepts.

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

The two signals combine into one score, weighted 75% to price dislocation and 25% to the event trigger, and anything below 0.20 is dropped.

Price is weighted more heavily because the price drop is the actual opportunity. The event evidence is there to explain why a name fell and to break ties between similarly cheap candidates. Both weights live in `screener_config.json`, so they can be retuned without touching code.

Under the hood the pipeline is fully asynchronous:

- It begins from a universe of up to 160 tickers (the SEC company list plus Yahoo's day-losers and most-active screeners).
- It narrows that to at most 50 genuinely dislocated names.
- Only then does it run the expensive SEC and news scanning.

SEC requests are throttled to stay inside their fair-access limits and carry a contact email in the user agent, which the SEC requires. The first version of all this was a hard-coded scraper over ten pharmaceutical tickers. We built that to get the SEC and news plumbing working on a known set before generalising it into the universe-wide screener.

The screened tickers, ranked by margin of safety, are surfaced in the dashboard's opportunity scanner:

![Screener](./public/screener.png)

---

### 4.2 Backtesting & Intrinsic Valuation Engine

Once the ingestion engine flags a ticker, the valuation engine pulls that company's financial statements and works out what the business is actually worth, independent of where the market is currently pricing it.

It runs a set of validation checks and produces the headline numbers retail investors care about: Earnings Power Value (EPV), Enterprise Value (EV), ROIC, OROIC and the Margin of Safety.

A core requirement for us was that the model be explainable. So every figure comes back with the intermediate values and the formula that produced it, and nothing is a black box.

The engine reads five years of statements per company from Financial Modeling Prep (income statement, balance sheet, owner earnings, ratios and the company profile), then derives the metrics below. We keep the maths conservative on purpose, because the goal is a floor on value rather than an optimistic projection.

```bash
# owner earnings are published quarterly, so annualise before they enter the maths
owners_earnings = 4 * average(quarterly_owner_earnings)

# conservative balance-sheet adjustments (Graham / Greenwald style)
adjusted_assets       = total_assets - 0.20 * accounts_receivable - goodwill
                      - (payables + accrued_expenses + deferred_revenue)
estimated_intangibles = average(R&D) * RND_multiplier + average(SG&A) * SGA_multiplier
reproduction_value    = adjusted_assets + estimated_intangibles   # cost to rebuild the business

# cost of capital, on a reproduction-value capital base
interest_rate  = average_interest_expense / average_debt
capital_base   = reproduction_value
equity_portion = capital_base - prevailing_debt                   # equity as the residual after debt
WACC = (equity_portion / capital_base) * cost_of_equity
     + (prevailing_debt / capital_base) * interest_rate * (1 - tax_rate)

# the core valuation
EPV              = owners_earnings / WACC                 # value of current earnings, no growth assumed
EV               = market_cap + prevailing_debt - prevailing_cash   # market_cap normalised to the filing currency
invested_capital = prevailing_equity + prevailing_debt - prevailing_cash
OROIC            = (owners_earnings * (1 - tax_rate)) / invested_capital
margin_of_safety = (EPV - EV) / EPV * 100                 # the headline Arbi-Score gap, in %
```

A positive Margin of Safety means the company's earning power (EPV) is worth more than what the market pays for the business (EV), and that gap is the cushion the investor is buying.

Two refinements in the current engine are worth flagging for anyone reading the numbers closely:

- **Owner earnings are annualised.** Financial Modeling Prep only publishes owner earnings quarterly, so the engine averages the recent quarters and multiplies by four before feeding EPV and OROIC. Dividing a quarterly earnings figure by an annual discount rate would understate both metrics by roughly four times, which was the source of some of the extreme valuations noted at the end of Milestone 2 (§9.2).
- **WACC sits on a reproduction-value capital base.** Rather than weighting book equity and debt, the cost of capital is weighted against the company's reproduction value (its assets restated at replacement cost, computed just above), with the equity portion taken as the residual after debt. This keeps the discount rate anchored to what it would actually cost to rebuild the business, in the same Greenwald asset spirit as the rest of the model.

On top of the valuation, the engine runs six Graham-style quality gates and reports both the verdict and the number behind it:

| Check | Default rule | Why it matters |
|---|---|---|
| Sufficient current ratio | current ratio > 1.5 | can it cover its short-term obligations |
| Reasonable P/E | P/E ≤ 30 | not overpaying for earnings |
| Conservatively financed | debt / assets < 0.25 | low leverage survives a downturn |
| No losses | net income ≥ 0 across 5 years | earnings are stable |
| Share buybacks | net repurchases over 5 years | management returns capital to shareholders |
| Sufficient earnings yield | earnings yield > 2× AAA bond yield (live from FRED) | Graham's hurdle: a stock must beat safe bonds by a wide margin |

All seven of these knobs (the tax rate, the cost of equity, the two intangible multipliers and the three ratio thresholds) are exposed to the user as sliders, so a more or a less cautious investor can re-run the whole analysis on their own assumptions.

A custom-settings analysis is computed live and returned only to that user. It is never written to the database, so the screener and stored valuations always reflect the same default assumptions and stay comparable.

Raw statements are cached in-process for an hour, so only the first analysis of a ticker pays the network cost and every settings tweak after that is pure maths. Logged-in users' slider positions persist across sessions (`user_settings` table), and a reset button restores the defaults.

The seven sliders, plus **Save** and **Reset to defaults**, live in a slide-in panel:

![Settings panel](./public/settings_panel.png)

We deliberately chose EPV over a discounted-cash-flow model.

A DCF lives or dies on its terminal-growth assumption, which is exactly the kind of guesswork that gets retail investors into trouble. EPV asks a simpler and harder-to-fudge question: if this company never grows again, what are its current earnings worth?

That is the right bias for a tool that hunts bargains rather than one that sells a growth story. The trade-off is that genuine high-growth companies will always look expensive here, which we are fine with, since they are not what ArbiSuits is for.

View this [pdf](https://drive.google.com/file/d/17o2slqp2dkeQmchIDDFR6bdqrL4SjKaa/view) to learn about the math behind this backtester.

#### Robustness: missing data, provider failures and currency

Real financial data is messy: an endpoint returns an empty list, a provider rate-limits us mid-run, or a company reports in a currency other than US dollars. The engine is built to degrade rather than crash, and four mechanisms carry most of that weight.

- **Safe indexing.** The single-object endpoints (company profile, key metrics, enterprise values) are read through a `get_index` helper that returns `None` instead of throwing when the provider hands back an empty list. One missing endpoint no longer aborts the whole valuation with an `IndexError`.

- **Per-check isolation.** The fifteen valuation and quality routines run from a single list, each wrapped in its own guard, so a failure is logged against the specific check that broke rather than surfacing as a bare stack trace. Today a failed check still stops that one company's valuation, but the structure is deliberately set up so a later version can skip the single missing metric and keep the rest; the code carries an inline note to that effect.

- **Typed provider errors.** Financial Modeling Prep failures are classified by HTTP status into a single `ProviderError`: an expired or invalid key (401 / 403), a free-plan-only endpoint (402), and a rate limit (429). The API turns that into a `503` carrying a human-readable message (`FMP API Key Expired`, `FMP Rate Limit Hit`, `FMP Free Plan`) instead of the opaque `500` these used to become, so the dashboard can tell the user *why* a valuation is unavailable rather than showing a blank card. The end-to-end story is in §8.

- **Currency normalisation.** Enterprise Value compares a market capitalisation, quoted in the stock's listing currency, against balance-sheet figures reported in the company's filing currency. When those differ, `convertCurrency` restates the market cap into the balance sheet's `reportedCurrency` with the `CurrencyConverter` library (an experimental large-language-model fallback covers the exotic pairs the library doesn't ship rates for), so EPV and EV are always measured on the same currency footing rather than silently mixing, say, US dollars and Danish kroner.

A known limitation follows from the same data reality: the model assumes an ordinary operating company with a full set of financial statements. Closed-end funds, preferred-share lines and some foreign listings do not file the statements it needs, so they cannot be valued and are recorded in a `failed_tickers` tally rather than shown with misleading placeholder numbers. Filtering the screener universe down to genuinely valuable operating companies before the expensive analysis runs is the natural next step here, and would also save the roughly ten provider calls each un-valuable ticker currently spends before failing.

---

### 4.3 Arbi-Score Dashboard

The dashboard presents the numbers from the valuation engine in a way a retail investor can actually read, so they can build an intuitive feel for a company's financial health and verify each figure through the explainable-model cards. They can also skim recent news on a company to get a quick sense of the sentiment and events around it.

What the dashboard is meant to show, and where each piece stands today:

| # | Capability | Status |
|---|---|---|
| 1 | Mispricing Score / Margin of Safety | Done |
| 2 | Intrinsic Value vs Market Price (EPV vs EV) | Done |
| 3 | Historical financial statements (income / balance / cash flow) with charts | Done |
| 4 | News feed with publisher images and timestamps | Done; sentiment scoring is a future direction |
| 5 | Opportunity Scanner (screener ranked by margin of safety) | Done |
| 6 | Analyse-another-ticker search and instant ticker validation | Done |
| 7 | Watchlist, portfolio value, mispricing-score history, and alerts | Future directions |

The front end is a React 19 + TypeScript single-page app built with Vite. State is kept with plain React hooks; there is no Redux or similar.

The seven valuation parameters are wired to sliders that re-run the analysis. A compact **Analyse ticker** box in the navbar (top right) lets an investor jump straight to another company without returning to the landing page.

After analysis, the dashboard lays out the company's stock information and the six Graham quality checks:

![Arbi-Score dashboard: stock information and quality checks](./public/results_page_1.png)

Below that sit the detailed metrics and the headline valuation figures (EPV, EV, ROIC, OROIC, Margin of Safety):

![Arbi-Score dashboard: metrics and key values](./public/results_page_2.png)

#### Financial statements

Summary metrics only get you so far. Before an investor trusts a Margin of Safety number, they usually want to see the raw statements it was built from. The dashboard pulls up to ten years of financials per company (Financial Modeling Prep is the primary source, and yfinance is an automatic fallback when FMP has a gap), and lays them out in a single panel with three tabs.

A toggle in the top-right switches between **Income**, **Balance Sheet** and **Cash Flow**. Every tab follows the same layout: a year-over-year chart of the headline series on top, and the full numeric table underneath. The `Auto / K / M / B` buttons rescale every figure at once, so a mega-cap and a small-cap can be read in the same units without squinting.

**Income statement.** This is the profit-and-loss view: how much the company sold, and how much of that it kept. The chart plots Revenue against Net Income side by side, and the table breaks the path from one to the other into Gross Profit, Operating Income, Net Income and EPS.

Reading it top to bottom tells you two things the valuation cares about. The gap between Revenue and Gross Profit is the margin story (how much it costs to make the product), and the run of Net Income across ten years is the stability story. A single loss year jumps straight out as a negative EPS bar, which is exactly what the "No losses" quality gate in §4.2 is checking for.

![Financial statements: income statement](./public/financials_income.png)

**Balance sheet.** This is the snapshot of what the company owns and owes on a given date. The chart shows Total Assets, Total Liabilities and Cash together, and the table adds Total Equity and Total Debt.

This tab is where the leverage picture lives. Liabilities climbing faster than equity, or debt that is large relative to assets, is what trips the "Conservatively Financed" check. The Cash row is the other half of the story: a healthy cash pile is the buffer that lets a company survive the exact kind of temporary shock ArbiSuits screens for, instead of being forced into a fire sale.

![Financial statements: balance sheet](./public/financials_balance_sheet.png)

**Cash flow.** Accounting profit and actual cash are not the same thing, and this tab is where the difference shows up. The chart plots Operating, Investing and Financing cash flows around a zero line, so money coming in and money going out are both visible at a glance, and the table adds Free Cash Flow.

Operating cash flow is the one that feeds the owner-earnings figure behind EPV, so a company whose reported profits never turn into operating cash is a red flag the summary metrics alone would hide. Negative Investing usually means the company is reinvesting in itself, and negative Financing usually means it is paying down debt or returning cash to shareholders through buybacks and dividends. Free Cash Flow at the bottom is what is genuinely left over after both.

![Financial statements: cash flow](./public/financials_cash_flow.png)

#### Recent news

The news feed is sourced from Yahoo Finance (yfinance) for a clean, well-attributed feed. Each article renders as a card with a publisher image, headline, source and relative timestamp, so an investor can gauge sentiment and recency at a glance:

![Recent news](./public/recent_news.png)

#### Reading a result: Costamare (CMRE)

To see why the explainability matters, take Costamare (CMRE) from the screens above, a global container-shipping firm.

- Its Earnings Power Value comes out around **$7.5B** against an Enterprise Value of roughly **$2.8B**, a ~173% Margin of Safety that floats it high on the scanner.
- Unlike a pre-profit name, its ROIC is genuinely positive (12.16%).
- Five of the six quality gates pass, but **Conservatively Financed fails** (debt/assets 39.22% against the 25% threshold).

That single red flag is the point of the explainable design. Shipping is a capital-intensive, cyclical business, so a user sees the large value gap *and* the leverage caveat side by side and decides for themselves whether the balance sheet is a dealbreaker. ArbiSuits surfaces the gap and the caveats together and leaves the judgement to the investor.

---

### 4.4 Authentication & Access Control

ArbiSuits runs on user accounts. An investor registers, logs in, and stays signed in across visits, so their saved valuation sliders (§4.2) and, as watchlists and portfolios come online, their positions follow them from session to session.

**Accounts and sessions.**

Register / login / logout are backed by bcrypt password hashing (per-user salt) and a zxcvbn strength gate that rejects weak passwords server-side with a human-readable reason, mirrored by a live strength meter in the UI.

A successful login issues a JWT stored in an **httpOnly** cookie, so JavaScript can't read it even through an XSS bug. The cookie is marked Secure and SameSite in production.

The session persists until logout or expiry, and **logout performs server-side token revocation** (via a `tokens_valid_from` stamp on the user), so a copied cookie stops working the instant the user signs out.

Registration and login live in a single modal that toggles between the two modes:

![Sign-up modal](./public/signup.png)

![Login modal](./public/authentication.png)

**How endpoints are gated.**

Every route that touches user data or triggers a valuation depends on `get_current_user`, which validates the cookie's JWT and rejects anything unauthenticated with a `401`:

| Protection | Applies to | What it does |
|---|---|---|
| Cookie-JWT auth (`get_current_user`) | analyse, per-user settings, ticker validation, account routes | 401 unless a valid, unrevoked session cookie is present |
| Origin / CSRF allow-list | all mutating requests (login, register, logout, settings write) | rejects requests whose `Origin` isn't on the allow-list |
| Rate limiting (slowapi) | auth and analysis routes | caps requests per IP (e.g. login 10/min, register 5/min) to blunt brute-force and abuse |
| Input validation (Pydantic) | every request body and path param | ticker regex + numeric bounds return `422` before any handler runs |
| Security headers + hidden docs | every response / production | `X-Content-Type-Options`, `Referrer-Policy`, HSTS in prod; OpenAPI docs disabled in production |

The engineering rationale behind these choices is in §10.

---

## 5. Tech Stack

| Layer | Technology | Status |
|---|---|---|
| Backend | Python, FastAPI, SQLAlchemy (async), Alembic, slowapi | Implemented |
| Frontend | React, TypeScript, Vite, Axios (hand-rolled CSS, no UI framework) | Implemented |
| Auth | bcrypt, JWT (PyJWT), zxcvbn password-strength gate | Implemented |
| Data sources | Financial Modeling Prep (financials), Yahoo Finance / yfinance (news + prices + screener), FRED (AAA bond yield), SEC EDGAR (filings) | Implemented |
| Databases | PostgreSQL | Implemented |
| Infrastructure | Docker, Docker Compose | Implemented |
| CI | GitHub Actions (backend and frontend jobs on every push and PR) | Implemented |
| AI & LLM | LangChain, OpenAI API, vector database | Future direction |
| Caching / scale-out | Redis | Future direction (currently an in-process TTL cache) |
| Deployment | Vercel (frontend), Render (backend + Postgres + cron orchestrator) | Planned |

### Getting started

Prerequisites: Docker Desktop (running) and Node 20+. The backend and database run
entirely in Docker, so no local Python setup is needed.

```bash
# 1. Secrets. Copy the examples and fill in the keys.
#    backend/.env  needs FMP_APIKEY, FRED_APIKEY, JWT_SECRET (>=32 chars)
#    frontend/.env needs VITE_API_URL=http://localhost:8000
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Start Postgres + backend (dev mode auto-runs the Alembic migrations). API on :8000.
docker compose -f backend/docker-compose.yml up --build -d

# 3. Populate the database (screener -> valuation -> Postgres).
#    One-off and slow (a few minutes: it values a few hundred stocks). Run it in the
#    backend container, which already has the keys and the right DB connection.
docker compose -f backend/docker-compose.yml exec -w / backend python -m backend.orchestrator

# 4. Frontend dev server on :5173.
cd frontend && npm install && npm run dev
```

Then open **http://localhost:5173/ArbiSuits** (the app is served under the `/ArbiSuits`
base path). Register an account, or open the screener to browse the stocks the
orchestrator just valued.

---

## 6. Architecture & Database Schema

### 6.1 Architecture

![Architecture](./public/architecture.png)

The system is split in two halves.

- An **offline pipeline** does the heavy lifting. The screener, valuation engine and orchestrator talk to four external data providers and chew through five years of statements per company, then write finished numbers into PostgreSQL.
- An **online API** just reads those numbers back.

The payoff is that the dashboard stays fast, and a provider being slow or rate-limiting us never turns into a slow page.

### 6.2 Database Schema

The valuation output is normalised across four metric tables (all keyed by `ticker_id` and `valuation_date`), plus a `users` table for authentication and a `user_settings` table for each user's saved valuation preferences. The schema is managed with Alembic migrations.

#### `users`

| Column | Type / Notes |
|---|---|
| `id` | UUID, primary key (`gen_random_uuid()`) |
| `email` | text, unique, indexed |
| `password_hash` | text, bcrypt |
| `username` | text, nullable |
| `created_at` | date, default now |
| `updated_at` | timestamptz, auto-updates |
| `tokens_valid_from` | timestamptz, nullable. Sessions issued before this instant are rejected (logout bumps it). |

#### `user_settings` (a user's saved valuation sliders, one row per user)

| Column | Type / Notes |
|---|---|
| `user_id` | UUID, primary key, references `users(id)` on delete cascade |
| `tax_rate` | numeric |
| `cost_of_equity` | numeric |
| `rnd_multiplier` | numeric |
| `sga_multiplier` | numeric |
| `current_ratio_sensitivity` | numeric |
| `pe_ratio_sensitivity` | numeric |
| `debt_to_assets_ratio` | numeric |
| `updated_at` | timestamptz, default now |

#### `key_metrics` (headline valuation results)

| Column | Type / Notes |
|---|---|
| `ticker_id` | text, primary key |
| `valuation_date` | date |
| `epv` | numeric |
| `ev` | numeric |
| `roic` | numeric |
| `oroic` | numeric |
| `margin_of_safety` | numeric |

#### `overall_metrics` (supplementary valuation figures)

| Column | Type / Notes |
|---|---|
| `ticker_id` | text, primary key |
| `valuation_date` | date, primary key |
| `estimated_reproduction_value` | numeric |
| `estimated_intangibles` | numeric |
| `average_gross_margins` | numeric |
| `return_on_equity` | numeric |
| `average_eps_growth` | numeric |
| `average_dividend_yield` | numeric |

#### `boolean_metrics` (Graham quality checks)

| Column | Type / Notes |
|---|---|
| `ticker_id` | text |
| `valuation_date` | date |
| `sufficient_current_ratio` | boolean |
| `sufficient_current_ratio_value` | numeric, nullable |
| `reasonable_price_to_earnings_ratio` | boolean |
| `reasonable_price_to_earnings_ratio_value` | numeric, nullable |
| `conservatively_financed` | boolean |
| `conservatively_financed_value` | numeric, nullable |
| `no_losses` | boolean |
| `no_losses_value` | date, nullable |
| `share_buy_backs` | boolean |
| `share_buy_backs_value` | numeric, nullable |
| `sufficient_earnings_yield` | boolean |
| `sufficient_earnings_yield_value` | text, nullable |

#### `qualitative_metrics`

| Column | Type / Notes |
|---|---|
| `ticker_id` | text, primary key |
| `valuation_date` | date, primary key |
| `company_name` | text |
| `description` | text |
| `sector` | text |
| `is_screener` | boolean, default true. Flags rows that belong in the opportunity scanner (custom-settings analyses are never stored). |

### 6.3 Entity-Relationship Diagram

A `users` row owns exactly one `user_settings` row. The four metric tables together make up one logical valuation, split across tables and joined on the shared `(ticker_id, valuation_date)` key.

```mermaid
erDiagram
    users ||--o| user_settings : "owns"
    key_metrics ||--|| overall_metrics : "same valuation"
    key_metrics ||--|| boolean_metrics : "same valuation"
    key_metrics ||--|| qualitative_metrics : "same valuation"

    users {
        uuid id PK
        text email UK
        text password_hash
        text username
        date created_at
        timestamptz updated_at
        timestamptz tokens_valid_from
    }
    user_settings {
        uuid user_id PK, FK
        numeric tax_rate
        numeric cost_of_equity
        numeric rnd_multiplier
        numeric sga_multiplier
        numeric current_ratio_sensitivity
        numeric pe_ratio_sensitivity
        numeric debt_to_assets_ratio
        timestamptz updated_at
    }
    key_metrics {
        text ticker_id PK
        date valuation_date PK
        numeric epv
        numeric ev
        numeric roic
        numeric oroic
        numeric margin_of_safety
    }
    overall_metrics {
        text ticker_id PK
        date valuation_date PK
        numeric estimated_reproduction_value
        numeric estimated_intangibles
        numeric average_gross_margins
        numeric return_on_equity
        numeric average_eps_growth
        numeric average_dividend_yield
    }
    boolean_metrics {
        text ticker_id PK
        date valuation_date PK
        boolean sufficient_current_ratio
        boolean reasonable_price_to_earnings_ratio
        boolean conservatively_financed
        boolean no_losses
        boolean share_buy_backs
        boolean sufficient_earnings_yield
    }
    qualitative_metrics {
        text ticker_id PK
        date valuation_date PK
        text company_name
        text description
        text sector
        boolean is_screener
    }
```

> The `_value` companion columns on `boolean_metrics` (which store the number behind each pass/fail verdict) are omitted from the diagram for readability; they are listed in full in §6.2.

### 6.4 API Reference

Every endpoint the front end talks to. Auth column: **cookie** requires a valid session cookie (`get_current_user`), **origin** enforces the CSRF / origin allow-list, and **public** is open.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/analyseTicker` | cookie | Default settings return a cached DB read; custom settings run a live valuation that is never stored. |
| `GET` | `/validateTicker/{ticker}` | cookie | Cheap existence check that rejects fake symbols before the expensive valuation (fails open). |
| `GET` | `/financials/{ticker}` | cookie | Up to ten years of income / balance-sheet / cash-flow statements (FMP primary, yfinance fallback, cached). |
| `POST` | `/companyNews` | origin | Recent, newest-first company news from yfinance. |
| `GET` | `/getScreenerData` | public | Screener rows (`is_screener` only), ranked by margin of safety. |
| `GET` | `/settings` | cookie | Read the user's saved valuation sliders. |
| `PUT` | `/settings` | origin | Save the user's valuation sliders. |
| `POST` | `/auth/register` | origin | Create an account (bcrypt + zxcvbn gate). |
| `POST` | `/auth/login` | origin | Issue a JWT cookie. |
| `POST` | `/auth/logout` | origin | Revoke the session server-side (`tokens_valid_from`). |
| `GET` | `/auth/me` | cookie | Return the current signed-in user. |
| `GET` | `/health` | public | Database reachability check for uptime monitoring. |

### 6.5 Request Flow

The offline job and the online request path never block each other. The orchestrator writes valuation rows on its own schedule, and a user's request only ever reads pre-computed numbers back.

```mermaid
sequenceDiagram
    actor U as Investor
    participant FE as React SPA
    participant API as FastAPI
    participant DB as PostgreSQL
    participant EXT as FMP / yfinance / FRED

    Note over EXT,DB: Offline (orchestrator, scheduled)
    EXT->>API: statements, prices, yields
    API->>DB: write valuation rows

    Note over U,DB: Online (per request, fast)
    U->>FE: analyse TICKER
    FE->>API: POST /analyseTicker (cookie)
    API->>DB: read pre-computed rows
    DB-->>API: metrics
    API-->>FE: JSON
    FE-->>U: rendered dashboard
```

---

## 7. Testing & Quality Assurance

ArbiSuits has **129 automated tests** (68 backend, 61 frontend) spanning unit, component and integration levels, and all of them run in CI on every push and pull request (`.github/workflows/ci.yml`). The count has grown from 87 as the settings, financials, news, ticker-search and validation features landed.

The suite is lean by design. It covers the parts that would hurt if they broke (authentication, the valuation maths, the screener, deploy-critical config) and lets trivial display code be covered indirectly. Every external API is stubbed, so the suite is fast and deterministic. The full test-by-test list, with what each test checks and how, lives in [TESTS.md](./TESTS.md).

### 7.1 Coverage

| Layer | Where | What it covers |
|---|---|---|
| Unit (backend) | `backend/tests/test_auth_unit.py` | password hashing (round-trip, salting, 72-byte truncation), safe user serialization, JWT cookie issue/decode, the origin / CSRF check |
| Unit (backend) | `backend/tests/test_backtester_unit.py` | the valuation engine's pure maths and missing-data guards: no division-by-zero on empty statements, zero-debt WACC, fail-soft on insufficient fundamentals |
| Unit (backend) | `backend/tests/test_config_unit.py` | deploy-critical Settings validation: Render-style database-URL rewriting, production refusing a weak JWT secret |
| Unit (backend) | `backend/tests/test_news_unit.py` | yfinance news shaping: preferred-share normalization (CMRE-PB to CMRE), nested-payload flattening, junk/no-title drop, newest-first ordering, fail-soft on provider error |
| Integration (backend) | `backend/tests/test_api.py` | health + security headers, the full register → me → logout flow (incl. server-side token revocation), input validation, password-strength rejection, email normalization, screener ranking & exclusion, analyse cache-hit / cache-miss / auth, custom-settings live analysis (ephemeral, bounds-checked), the per-user settings endpoints, ticker validation (`/validateTicker`, incl. fail-open), the news endpoint and origin check |
| Unit (frontend) | `src/__tests__/api.test.ts`, `format.test.ts`, `passwordStrength.test.ts` | every API-client call (endpoint + payload + return), the currency / percentage / number / relative-time formatters, and the password-strength meter that gates registration |
| Component (frontend) | `src/__tests__/Screener.test.tsx`, `LoginPanel.test.tsx`, `SettingsPanel.test.tsx`, `NavBar.test.tsx`, `NewsCard.test.tsx`, `Toast.test.tsx`, `financialsChart.test.ts` | screener search/filter/empty/selection; login mode toggle, submit, password reveal, error display; settings sliders + reset; navbar ticker search (submit, uppercase, lock-while-loading); news card (headline, source · time, image-optional); toast lifecycle (fire, auto-expire, dismiss, stack); financials chart series mapping |

### 7.2 Tooling

- **Backend.** pytest, pytest-asyncio, and httpx (driving the app in-process via `ASGITransport`). Integration tests run against a disposable `arbisuits_test` PostgreSQL database, created and migrated with the project's real Alembic migrations so the schema matches production. Tables are truncated between tests, the rate limiter is disabled, and the FMP / yfinance / FRED calls are stubbed.
- **Frontend.** Vitest with React Testing Library and a jsdom environment. `axios` and the API client are mocked so component tests exercise behaviour, not the network.

### 7.3 Running the Tests

```bash
# Backend: 68 tests (creates/migrates arbisuits_test automatically; needs Postgres running)
python -m pytest backend/tests

# Backend: unit tests only, no database required
python -m pytest backend/tests/test_auth_unit.py backend/tests/test_backtester_unit.py backend/tests/test_config_unit.py backend/tests/test_news_unit.py

# Frontend: 61 tests
cd frontend && npm run test
```

CI runs both suites automatically. The backend job spins up a Postgres service container, smoke-imports every worker module (orchestrator, backtester, screener) to catch import-time crashes, then runs pytest. The frontend job runs the TypeScript build and vitest.

---

## 8. Bugs and Fixes

Notable bugs found and fixed while building out the system. Each was traced to its root cause and fixed at the shared choke point rather than patched per-caller, so a sibling caller couldn't stay broken. The full narrative is in [MILESTONE3.md](./MILESTONE3.md) §3.

| Symptom | Root cause | Fix |
|---|---|---|
| Screener never updated after analysing a stock | rows were stored with `is_screener = false`, so the scanner query excluded them | store screener analyses with the flag set; backfill existing rows |
| Analysis interrupted / wrong result when switching tickers quickly | a stale closure captured the old `ticker`, so a slow response overwrote a newer one | guard every async response with a `latestTicker` ref before applying it |
| Financials / news spun forever ("no data" then nothing) | axios had **no timeout** (default ∞), so any upstream stall hung the request indefinitely; `null` also meant both "loading" and "empty" | 20s cap on provider-backed fetches + a tri-state loading model (`loading` / `empty` / `data`) so the empty message never shows mid-load |
| News section empty for many valid stocks | an over-aggressive 30-day filter discarded real, older articles from thinly-covered names | drop the day window; the feed is already the most-recent set, and the relative-time label conveys age |
| Navbar grew vertically mid-analysis | the analyse button's height was content-driven, so a spinner (taller than text) resized the bar | fixed-height flex button, so swapping text ↔ spinner can't move layout |
| Injection / absurd valuation inputs | settings were unbounded and the ticker was a raw string | Pydantic `Field(ge/le)` bounds + a ticker regex return `422` before any handler runs (also kills a WACC=0 `ZeroDivisionError`) |
| EPV / OROIC understated (feeding the implausible valuations noted in §9.2) | FMP publishes owner earnings quarterly, but they were divided by an annual WACC without conversion | annualise owner earnings (average recent quarters × 4) before they enter EPV and OROIC |
| FMP refusals surfaced as opaque `500`s | provider errors weren't mapped to a response | a typed `ProviderError` returns `503` with a readable message (`FMP API Key Expired` / `Rate Limit Hit` / `Free Plan`) |
| Whole app "frozen" on day 2 after a reboot | **not our code**: Docker Desktop's Windows port proxy wedged; the app was healthy inside the container | operational fix (`wsl --shutdown` + restart Docker); the health-check-first triage habit is now documented in [backend/README.md](./backend/README.md) |

---

## 9. Timeline

### 9.1 Milestone 1: Technical Proof of Concept ✅ Completed

Goal: prove the core idea end to end, that we can pull the right data and put a price-distressed, legally-flagged shortlist in front of a user.

Delivered:

- A Python backend that discovers a market universe, screens it for price distress, and pulls SEC 8-K filings and financial news for the shortlisted names.
- A React + Vite front end wired to the backend, so a ticker typed in the browser comes back with live data.

How we knew it was done: running the pipeline over a live universe produced a non-trivial shortlist of distressed, news-corroborated tickers, and the front end could request and display data for any of them.

### 9.2 Milestone 2: Prototype ✅ Completed

Goal: turn the raw shortlist into something an investor can act on, with real valuations, a dashboard, and accounts.

Delivered:

- The intrinsic-valuation engine (EPV, EV, ROIC, OROIC, Margin of Safety) and the five Graham quality checks, all explainable down to the intermediate figures (§4.2).
- An orchestrator that runs screener → valuation → database, persisting results across the four metric tables so the dashboard reads pre-computed numbers instead of waiting on external APIs.
- The dashboard itself: live metrics, the opportunity-scanner table, and the settings panel that lets a user re-run the analysis on their own assumptions (§4.3).
- User accounts with register / login / logout, backed by bcrypt password hashing and JWT cookies.
- A refined dashboard UIUX that is user-friendly and easy to navigate.

Rooms for improvement we noted at the time:

- The backtester provided erroneous or extreme valuations like a margin-of-safety of 500%. Although this is remotely possible, it is more likely that some erroneous calculation is corrupting the values. More comprehensive testing is required along with manual verification to improve quality of the backtester.
- The screener regularly proposes stocks that fail basic Graham/Buffett style quality checks. We need to experiment with other screener strategies and compare the results to find one more suitable.
- Collectively, we need to invest more time in experimenting with different approaches.

### 9.3 Milestone 3: Extension ✅ Completed

Goal: extend the system with useful features, harden it with system/user testing, and document it to a production standard.

**Delivered** (30 commits, +4,985 / −863 lines across 75 files; the full write-up is in [MILESTONE3.md](./MILESTONE3.md)):

- **Financial statements panel.** Up to ten years of income, balance-sheet and cash-flow statements (FMP primary, yfinance fallback, cached), with per-statement charts and unit scaling (§4.3).
- **Settings panel, fully wired.** Per-user valuation sliders persisted to `user_settings`, custom-settings analysis computed live and kept **ephemeral** (never pollutes the shared screener), one-click reset, and `Field(ge/le)` bounds that reject injection/absurd inputs (§4.2).
- **News revamp.** Provider moved from Finnhub to yfinance; redesigned cards (image · headline · `source · relative-time`), newest-first, fail-soft (§4.3).
- **Analyse-another-ticker search** in the navbar plus **instant ticker validation** (`/validateTicker`, fail-open) that rejects fake symbols before the expensive valuation.
- **Authentication hardened.** Server-side token revocation on logout, on top of the bcrypt + JWT-cookie + zxcvbn + rate-limit + origin-check stack (§4.4).
- **Backtester & performance optimisation.** Valuation-engine redesign and correctness fixes; all blocking provider work moved off the async event loop (`asyncio.to_thread`); three in-process caching layers (financials, news and ticker-existence) so repeated dashboard views don't re-hit the providers. The mechanics are detailed in §10 ("Performance and caching").
- **Reusable toast system** and consistent loading states across news and financials.
- **Wider screener coverage** across more exchanges, with a `failed_tickers` tally for symbols the valuation can't price.
- **System/user testing.** Suite grown from 87 to 129 with CI kept green throughout (§7), and a documented bug-fix record (§8).

**Future directions** (beyond the current build):

- an LLM legal-intelligence module (chunk/embed the ingestion text into a vector store and summarise filing risk),
- a Discord/Telegram alert bot,
- portfolio tracking and watchlists (the portfolio schema and API are drafted in [PORTFOLIO.md](./PORTFOLIO.md)),
- a production deployment to Vercel + Render.

---

## 10. Software Engineering Practices

This section walks through how the project was actually built, stage by stage, and the evidence behind each.

### Requirements

We started from the user stories in 3.3 rather than a feature wishlist. Each story is written from the point of view of a retail investor with a specific frustration.

One requirement we set early and have stuck to is that ArbiSuits is a research tool, not an advisor: it explains and ranks, it never tells anyone to buy or sell, and it never places a trade. We also focused heavily on explainability and grounded each decision we made.

### Design

The big architectural decision was to split the system into an offline pipeline that does the heavy-lifting analysis and online APIs that just collect data.

The screener, valuation engine and orchestrator talk to four external data providers and chew through five years of statements per company. So the pipeline writes finished numbers into PostgreSQL and the API reads them back. The dashboard stays fast, and a provider being slow or rate-limiting us never turns into a slow page. The diagrams in `public/` (the ingestion pipeline and the overall architecture) are the design we worked from.

### Implementation

The backend is organised so each capability is its own package: `screener`, `scraper`, `backtester`, `news`, `handlers`, `api`, `models`, `database`, tied together by a thin `orchestrator`.

Configuration lives in one place, a Pydantic settings object reading from `.env`, and the same `ENVIRONMENT` flag switches development and production behaviour.

The order we built things in was deliberate:

- the ten-ticker scraper proof of concept came before the general screener,
- the screener-to-database path was working before the valuation engine was plugged in,
- and authentication went on last, once the product underneath it was solid.

### Version control and collaboration

We worked on GitHub with a pull-request flow rather than pushing straight to main. The history has 106 commits between the two of us, with feature work happening on branches and merged through 26 reviewed pull requests.

The commit messages map to real units of work (the screener and orchestrator, backend authorisation and token revocation, the settings and financials features, the news provider swap, hiding the API schema in production, the dev/prod switch), so the history reads as a record of how the project actually grew. We additionally used Linear to track progress and craft tickets.

### Testing and quality

Quality rests on three layers.

1. **Static safety nets** run on every build: TypeScript type-checking in the front end, ESLint, and Pydantic validating every request and response on the backend.
2. **The automated test suite** described in §7: 129 tests spanning unit, component and integration levels, covering authentication, the valuation maths, the screener, the news/financials/settings features and deploy-critical configuration, with all external APIs stubbed so the suite is fast and deterministic. Each test is catalogued in [TESTS.md](./TESTS.md).
3. **Continuous integration.** A GitHub Actions workflow runs on every push and pull request to `main`: the backend job brings up a Postgres service container, smoke-imports the worker modules to catch import-time crashes, and runs the full pytest suite against a schema built by the real Alembic migrations, while the frontend job runs the TypeScript build and vitest in parallel.

We still test the full data pipeline manually end to end, since it depends on live third-party data that isn't meaningful to assert against. The remaining gaps are a browser end-to-end test and line-coverage reporting.

### Security

Authentication (the user-facing mechanics are in §4.4) was treated as something to get right rather than bolt on. Two details worth calling out beyond that section:

- login compares against a dummy bcrypt hash when the email doesn't exist, so an attacker can't tell registered emails apart by response timing;
- secrets live in a git-ignored `.env`, with an `.env.example` documenting the keys so a fresh checkout knows exactly what it needs.

Everything else (bcrypt + salt, the zxcvbn gate, httpOnly/Secure/SameSite cookies, server-side token revocation, rate limits, the origin allow-list, security headers, and hidden production docs) is covered in §4.4.

### Performance and caching

The offline/online split (§6.1) keeps the slow work off the request path, and a second layer of in-process caches keeps the online path from repeating work it has already done. Three caches are live today, each matched to how often its underlying data actually changes:

- **News** (`news.py`) is a dictionary keyed by `(ticker, days)` with a one-hour time-to-live. Company news barely moves within an hour, so the first request for a ticker pays the yfinance round-trip and the rest are served from memory until the entry expires.
- **Financials** (`financials.py`) is an `lru_cache` of the last 256 statement fetches. Filings only change once a quarter, so there is no expiry clock; the cache simply holds the most recently viewed companies and a redeploy is the natural bust. Because `lru_cache` never stores exceptions, a transient provider failure is retried on the next request rather than being frozen in as a permanent "no data".
- **Ticker existence** (`routes.py`) is a small `{symbol: bool}` map behind `/validateTicker`. Whether a symbol exists is effectively permanent, so the answer is remembered for the life of the process and a fake ticker is rejected without paying for a second provider lookup.

Underneath all of this, every blocking provider call (the `requests`-based FMP client and the FRED and yfinance lookups) is dispatched through `asyncio.to_thread`, so a slow third party never blocks FastAPI's event loop and one user's analysis can't stall everyone else's requests. The two analysis paths differ deliberately: a default-settings analysis skips the providers entirely and reads the orchestrator's pre-computed rows straight from PostgreSQL, while a custom-settings run recomputes live so a user's private slider values are never written to the shared store.

### DevOps and deployment

A Dockerfile and docker-compose bring up PostgreSQL and the backend together, and the database migrations run automatically when the container starts, so a fresh checkout is one command away from a working stack. The dev and production split is driven by a single environment variable rather than two separate images.

---

## 11. Conclusion

ArbiSuits is an Apollo 11 targeted NUS Orbital project exploring the intersection of financial analysis, news investigation and AI-assisted research. By combining filing ingestion, conservative intrinsic valuation, and a focused investment dashboard, our project aims to make arbitrage research more accessible to retail investors.
