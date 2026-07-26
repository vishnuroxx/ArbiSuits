"""Unit tests for the backtester's pure helpers and its missing-data guards.

These lock in the division-by-zero and insufficient-fundamentals fixes. Building a
real StockAnalysis hits the FMP network in __init__, so we construct a bare instance
with __new__ and set only the attributes each method actually reads.
"""

import pytest

from backend.backtester import orbitalBacktesting as orbital
from backend.backtester.orbitalBacktesting import FMClient, ProviderError, StockAnalysis, analyser
from backend.models.backtestingModels import Settings


def _bare(**attrs):
    """A StockAnalysis with no network calls; populate only what a test touches."""
    obj = StockAnalysis.__new__(StockAnalysis)
    for key, value in attrs.items():
        setattr(obj, key, value)
    return obj


def test_find_avg_of_empty_data_is_zero():
    """_findAvg returns 0 for empty data instead of dividing by zero."""
    assert _bare()._findAvg([], "ownersEarnings") == 0.0


def test_find_avg_computes_rounded_mean():
    """_findAvg averages the named field across rows and rounds to two decimals."""
    assert _bare()._findAvg([{"x": 10}, {"x": 21}], "x") == 15.5


def test_wacc_with_no_debt_is_cost_of_equity():
    """A debt-free company's WACC collapses to the cost of equity (no div-by-zero)."""
    obj = _bare(balanceSheets=[{"totalDebt": 0}], costOfEquity=0.1, taxRate=0.38)
    assert obj._calculateWACC() == 0.1


def test_delta_percentage_is_change_from_a_to_b():
    """_deltaPercentage returns the percentage change between two values."""
    assert _bare()._deltaPercentage(100, 150) == 50.0


def test_convert_currency_falls_back_to_unconverted_for_unsupported_currency():
    """A currency ECB doesn't cover (ARS) returns the value unconverted, not a crash."""
    obj = _bare(balanceSheets=[{"reportedCurrency": "ARS"}])
    assert obj.convertCurrency(1000) == 1000


def test_analyse_returns_none_when_core_statements_missing():
    """analyse() fails soft (returns None) rather than crashing on missing fundamentals."""
    obj = _bare(symbol="GDV", balanceSheets=[], incomeStatements=[], ownersEarningStatements=[])
    assert obj.analyse() is None


class _Refused:
    """Stand-in for an FMP response that came back with a refusal status."""

    def __init__(self, status):
        self.status_code = status


@pytest.mark.parametrize("status, message", [
    (403, "FMP API Key Expired"),
    (401, "FMP API Key Expired"),
    (429, "FMP Rate Limit Hit"),
    (402, "FMP Free Plan"),
])
def test_provider_refusal_surfaces_message(monkeypatch, status, message):
    """FMP refusing us raises the user-facing reason instead of silently returning None."""
    monkeypatch.setattr(FMClient, "FMP_APIKEY", "dummy-key")
    monkeypatch.setattr(orbital.requests, "get", lambda *a, **k: _Refused(status))

    with pytest.raises(ProviderError, match=message):
        analyser("AAPL", Settings())


def test_pe_check_follows_the_pe_sensitivity_setting():
    """The PE pass/fail is driven purely by the priceToEarningsRatioSensitivity setting."""
    fixed = {"financialRatios": [{"priceToEarningsRatio": 381.12}], "booleanMetrics": {}}

    strict = _bare(**fixed, _StockAnalysis__priceToEarningsRatioSensitivity=30)
    strict.peRatioCheck()
    assert strict.booleanMetrics["Reasonable Price to Earnings Ratio"][0] is False

    lenient = _bare(**fixed, _StockAnalysis__priceToEarningsRatioSensitivity=400)
    lenient.peRatioCheck()
    assert lenient.booleanMetrics["Reasonable Price to Earnings Ratio"][0] is True
