"""Pure portfolio-value logic: no network and no yfinance, so it can be tested directly."""

from __future__ import annotations

from collections.abc import Iterable, Mapping

import pandas as pd

from .schemas import Holding


def quantities_by_ticker(holdings: Iterable[Holding]) -> dict[str, float]:
    """Returns the shares held per ticker, with tickers upper-cased and repeated tickers summed."""
    quantities: dict[str, float] = {}
    for holding in holdings:
        ticker = holding.ticker.upper()
        quantities[ticker] = quantities.get(ticker, 0.0) + holding.quantity
    return quantities


def combine_holdings(closes_by_ticker: Mapping[str, pd.Series], quantities: Mapping[str, float]) -> dict:
    """Returns the portfolio's value on each date as {"dates": [...], "closes": [...]}, oldest first.

    Every ticker's daily closes are joined into one table on the union of their dates. Any missing
    entry is filled with 0, so it adds nothing to that day's total. That covers a ticker with no price
    data at all (an invalid ticker), the days before a ticker existed, and days a ticker did not trade.
    A day's value is the sum of close times quantity across tickers.

    Args:
        closes_by_ticker: Daily closes per ticker, indexed by "YYYY-MM-DD" strings. An empty series
            stands for a ticker with no data.
        quantities: Shares held per ticker. Must have an entry for every ticker in closes_by_ticker.

    Returns:
        The portfolio's daily value, or empty lists when no ticker has any data.
    """
    table = pd.DataFrame(dict(closes_by_ticker)).sort_index().fillna(0.0)
    shares = pd.Series({ticker: quantities[ticker] for ticker in table.columns}, dtype=float)
    value = table.mul(shares, axis=1).sum(axis=1)
    return {"dates": [str(date) for date in value.index], "closes": [float(v) for v in value]}
