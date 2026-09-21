<br>

<p align="center">
  <img src="public/ArbiSuits.png" alt="ArbiSuits" height="190">
</p>

<br>

<p align="center">
  <img alt="Python 3.12+" src="https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white">
  <img alt="React 19 + TypeScript" src="https://img.shields.io/badge/React%2019-TypeScript-61DAFB?logo=react&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-async-009688?logo=fastapi&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-async-4169E1?logo=postgresql&logoColor=white">
  <img alt="Deployed" src="https://img.shields.io/badge/status-deployed-44cc11">
</p>

---

## What it does

ArbiSuits is a portfolio dashboard built around one question: is this portfolio actually optimal?

Add your holdings and see their combined value charted against the S&P 500 over 6M to 10Y, not just a balance, but whether you're actually beating the index. Set a start date to measure profit and loss from any point in the past. Group holdings into categories, and if one has drifted too far, drag it back to target. Every holding in it scales together, entry prices and total value untouched.

Underneath sits the **Arbi-Score**, a Graham/Buffett-style valuation engine that screens for stocks the market has oversold on legal or regulatory fear, then scores each one against its real intrinsic worth. It's research, not advice. ArbiSuits never tells you to buy or sell.

## Core features

**Portfolio Manager**
- Add securities by ticker, quantity, and cost basis, grouped into custom categories
- Performance charted against the S&P 500 across 6M / 1Y / 5Y / 10Y
- Custom start date for profit-and-loss tracking
- Drag-to-rebalance by category, holding total value constant
- On-demand live pricing
- No account needed, your portfolio lives in your browser

**Arbi-Score valuation engine**
- Fundamentals screener: ROE, P/E, gross margin, dividend yield, market cap
- EPV, EV, ROIC, OROIC, and Margin of Safety from five years of statements
- Six Graham-style quality gates: leverage, valuation, liquidity, earnings stability, buybacks, earnings yield

## How it works

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Zustand, Axios |
| Backend | Python, FastAPI (async), Pydantic |
| Market Data | Yahoo Finance, Finnhub |
| Infrastructure | Docker, GitHub Actions, Vercel, Railway |

**Portfolio Manager, end to end**

Your holdings never leave your browser. Zustand holds the portfolio in memory and mirrors it to `localStorage`, so it survives a refresh but isn't sent to or stored by the server. The API is only ever asked for market data and every response is used to compute the chart or the row values on the client; nothing about your portfolio is written to a database.

<p align="center">
  <img src="public/Portfolio_Sequence_Diagram.png" alt="Sequence diagram: adding a security, loading the performance chart, and rebalancing" width="80%">
</p>

## User guide

### 1. Start a portfolio

Click **Begin** on the intro screen to scroll into the Portfolio Manager.

### 2. Add a security

Click **+ Add Security**, then:

1. Enter a **ticker** (e.g. `AAPL`)
2. Set **quantity**
3. Set **price per share**, or click **Use current price** for a live quote
4. Pick or create a **category**
5. Click **Add to portfolio**

Each row shows entry price, quantity, value, and gain/loss, with ↻ to refresh its price and ✕ to remove it.

<table align="center">
  <tr>
    <td><img src="public/Add_Security_rounded.png" alt="Add Security dialog" height="280"></td>
    <td><img src="public/Current_Portfolio_rounded.png" alt="Current Portfolio panel" height="280"></td>
  </tr>
</table>

### 3. Set a start date

Defaults to today. Move it back — up to ten years — to measure P/L from that date instead.

### 4. Track performance

The **Analysis** chart plots your return against the S&P 500 over 6M / 1Y / 5Y / 10Y.

<p align="center">
  <img src="public/Securities_Graph_rounded.png" alt="Analysis chart vs. S&P 500" width="90%">
</p>

### 5. Rebalance

Drag a category's slider in **Portfolio Weightage** to set a new target share — the rest adjust to keep the total at 100%.

- **Apply** — scales that category's holdings to match, same total value
- **Reset** — discards the preview

<p align="center">
  <img src="public/Portfolio_Weightage_rounded.png" alt="Portfolio Weightage donut chart" width="45%">
</p>

## License

Licensed under the [MIT License](./LICENSE).
