"""Pure portfolio-value logic: no network and no yfinance, so it can be tested directly."""

from __future__ import annotations

import datetime as dt
from collections.abc import Iterable, Mapping

import pandas as pd

from .schemas import Holding

MAX_START_GAP_DAYS = 7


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


def _point(closes: pd.Series, position: int) -> tuple[str, float]:
    """Returns the date and close at a position in a series of closes indexed by "YYYY-MM-DD"."""
    return str(closes.index[position]), float(closes.iloc[position])


def start_and_latest(since: pd.Series, recent: pd.Series, on_date: dt.date) -> dict | None:
    """Returns a ticker's close on its first trading day on or after `on_date`, and its latest close.

    The result is {"startDate", "startPrice", "latestDate", "latestPrice"}. Three cases:

    - Normal: the first close on or after the start date, and the last close overall.
    - The ticker had no trading within MAX_START_GAP_DAYS of the start date (it did not exist yet), so
      startDate and startPrice are None. The first close after that would be a different date's price.
    - The start date is after the last trading day (a weekend, or before today's session), so nothing
      has moved since. The start price is the latest price.

    Args:
        since: Closes from the start date onward, indexed by "YYYY-MM-DD", oldest first.
        recent: The latest few closes. Only read when `since` is empty.
        on_date: The date the portfolio starts on.

    Returns:
        The result above, or None when Yahoo has no prices for the ticker at all (an invalid ticker).
    """
    if since.empty:
        if recent.empty:
            return None
        latest_date, latest_price = _point(recent, -1)
        return {"startDate": latest_date, "startPrice": latest_price, "latestDate": latest_date, "latestPrice": latest_price}

    first_date, first_price = _point(since, 0)
    latest_date, latest_price = _point(since, -1)
    traded_near_start = (dt.date.fromisoformat(first_date) - on_date).days <= MAX_START_GAP_DAYS
    return {
        "startDate": first_date if traded_near_start else None,
        "startPrice": first_price if traded_near_start else None,
        "latestDate": latest_date,
        "latestPrice": latest_price,
    }
