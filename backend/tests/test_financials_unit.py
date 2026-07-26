"""Unit tests for the financials providers and fallback resolution (no network)."""

import pandas as pd

from backend.backtester import financials as fin_mod
from backend.backtester.financials import _from_yfinance, getFinancials


def _frame(rows: dict, years: list[int]) -> pd.DataFrame:
    """A statement DataFrame shaped like yfinance's: row labels x year-end columns."""
    cols = [pd.Timestamp(f"{y}-12-31") for y in years]
    return pd.DataFrame.from_dict(rows, orient="index", columns=cols)


class FakeTicker:
    def __init__(self, symbol):
        pass

    income_stmt = _frame(
        {"Total Revenue": [100, 90, None], "Net Income": [10, float("nan"), None]},
        [2025, 2024, 2021],
    )

    balance_sheet = _frame({"Total Assets": [500]}, [2025])
    cashflow = pd.DataFrame()
    info = {"financialCurrency": "USD"}


def test_yfinance_rows_align_by_year_missing_and_nan_are_null(monkeypatch):
    """The yfinance provider reshape: year alignment, missing rows, NaN cells."""
    monkeypatch.setattr(fin_mod.yf, "Ticker", FakeTicker)

    result = _from_yfinance("TEST")

    assert result["years"] == ["2025", "2024"]
    assert result["currency"] == "USD"
    assert result["income"]["Revenue"] == [100, 90]
    assert result["income"]["Net Income"] == [10, None]
    assert result["income"]["Gross Profit"] == [None, None]
    assert result["balance"]["Total Assets"] == [500, None]
    assert result["cashflow"]["Free Cash Flow"] == [None, None]


def test_getfinancials_falls_back_when_primary_fails_or_is_empty(monkeypatch):
    """A raising or empty provider falls through to the next; first with data wins."""
    good = {"years": ["2025"], "currency": "USD", "income": {}, "balance": {}, "cashflow": {}}
    empty = {"years": [], "currency": "USD", "income": {}, "balance": {}, "cashflow": {}}

    def raising(_):
        raise RuntimeError("FMP key expired")

    def returns_empty(_):
        return empty

    def returns_good(_):
        return good

    monkeypatch.setattr(fin_mod, "_PROVIDERS", (raising, returns_empty, returns_good))
    getFinancials.cache_clear()
    assert getFinancials("TEST") == good

    monkeypatch.setattr(fin_mod, "_PROVIDERS", (raising, returns_empty))
    getFinancials.cache_clear()
    assert getFinancials("TEST") == fin_mod._EMPTY_RESULT
