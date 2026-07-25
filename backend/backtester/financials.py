"""Historical annual statements for the Financials section.

Each provider is a `(ticker) -> dict` returning the same shape:

    {"years": ["2025", "2024", ...],       # newest first
     "currency": "USD",
     "income" / "balance" / "cashflow": {"Revenue": [value | None, ...], ...}}

getFinancials tries the providers in order and returns the first with data — FMP
(10 years) first, yfinance (free, ~4 years) as fallback when FMP is down or keyless.
"""

from functools import lru_cache

import pandas as pd
import yfinance as yf

from .orbitalBacktesting import FMClient

_EMPTY_RESULT = {"years": [], "currency": "USD", "income": {}, "balance": {}, "cashflow": {}}


# yfinance Provider
_YF_STATEMENTS = {
    "income": ("income_stmt", {
        "Revenue": "Total Revenue",
        "Gross Profit": "Gross Profit",
        "Operating Income": "Operating Income",
        "Net Income": "Net Income",
        "EPS": "Diluted EPS",
    }),
    "balance": ("balance_sheet", {
        "Total Assets": "Total Assets",
        "Total Liabilities": "Total Liabilities Net Minority Interest",
        "Total Equity": "Stockholders Equity",
        "Cash": "Cash And Cash Equivalents",
        "Total Debt": "Total Debt",
    }),
    "cashflow": ("cashflow", {
        "Operating": "Operating Cash Flow",
        "Investing": "Investing Cash Flow",
        "Financing": "Financing Cash Flow",
        "Free Cash Flow": "Free Cash Flow",
    }),
}


def _cell(frame: pd.DataFrame, row_label: str, col) -> float | None:
    """One cell as a JSON-safe float, or None if the row or value is missing."""
    if row_label not in frame.index:
        return None
    value = frame.at[row_label, col]
    return None if pd.isna(value) else float(value)


def _from_yfinance(ticker: str) -> dict:
    stock = yf.Ticker(ticker)

    frames = {}
    for name, (prop, _) in _YF_STATEMENTS.items():
        try:
            frames[name] = getattr(stock, prop)
        except Exception:
            frames[name] = pd.DataFrame()

    income = frames["income"]
    if income is None or income.empty:
        return _EMPTY_RESULT

    our_rows = [r for r in _YF_STATEMENTS["income"][1].values() if r in income.index]
    years = []
    for col in sorted(income.columns, reverse=True):
        if any(pd.notna(income.at[row, col]) for row in our_rows):
            years.append(str(col.year))

    try:
        currency = stock.info.get("financialCurrency") or "USD"
    except Exception:
        currency = "USD"

    result = {"years": years, "currency": currency}
    for name, (_, fields) in _YF_STATEMENTS.items():
        frame = frames[name]
        col_of_year = {str(col.year): col for col in frame.columns} if not frame.empty else {}
        result[name] = {}
        for label, row in fields.items():
            result[name][label] = [
                _cell(frame, row, col_of_year[y]) if y in col_of_year else None
                for y in years
            ]
    return result


# FMP Provider
_FMP_YEARS = 10
_FMP_STATEMENTS = {
    "income": ("income-statement", {
        "Revenue": "revenue",
        "Gross Profit": "grossProfit",
        "Operating Income": "operatingIncome",
        "Net Income": "netIncome",
        "EPS": "eps",
    }),
    "balance": ("balance-sheet-statement", {
        "Total Assets": "totalAssets",
        "Total Liabilities": "totalLiabilities",
        "Total Equity": "totalEquity",
        "Cash": "cashAndCashEquivalents",
        "Total Debt": "totalDebt",
    }),
    "cashflow": ("cash-flow-statement", {
        "Operating": "netCashProvidedByOperatingActivities",
        "Investing": "netCashProvidedByInvestingActivities",
        "Financing": "netCashProvidedByFinancingActivities",
        "Free Cash Flow": "freeCashFlow",
    }),
}


def _from_fmp(ticker: str) -> dict:
    client = FMClient()

    rows_by_year = {}
    for name, (endpoint, _) in _FMP_STATEMENTS.items():
        rows = client.search(f"{endpoint}?symbol={ticker}&limit={_FMP_YEARS}&period=annual")
        rows_by_year[name] = {row["date"][:4]: row for row in rows if row.get("date")}

    income = rows_by_year["income"]
    years = sorted(income, reverse=True)
    currency = "USD"
    if years:
        currency = income[years[0]].get("reportedCurrency") or "USD"

    result = {"years": years, "currency": currency}
    for name, (_, fields) in _FMP_STATEMENTS.items():
        rows = rows_by_year[name]
        result[name] = {}
        for label, field in fields.items():
            result[name][label] = [rows.get(year, {}).get(field) for year in years]
    return result


_PROVIDERS = (_from_fmp, _from_yfinance)


@lru_cache(maxsize=256)
def getFinancials(ticker: str) -> dict:
    """Annual income / balance / cash-flow statements, newest year first.

    Cached until the process restarts — filings change quarterly and a redeploy busts it.
    """
    for provider in _PROVIDERS:
        try:
            result = provider(ticker)
        except Exception:
            continue
        if result["years"]:
            return result
    return _EMPTY_RESULT
