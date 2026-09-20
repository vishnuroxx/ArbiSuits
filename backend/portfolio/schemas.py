"""Request models for the portfolio endpoints."""

from __future__ import annotations

import datetime as dt
from typing import Annotated

from pydantic import BaseModel, Field, field_validator

MAX_HOLDINGS = 50
MAX_LOOKBACK_YEARS = 10
TICKER_PATTERN = r"^[A-Za-z.\-]{1,10}$"

Ticker = Annotated[str, Field(pattern=TICKER_PATTERN)]


def _years_ago(day: dt.date, years: int) -> dt.date:
    """Returns the same calendar day `years` earlier (29 February becomes the 28th when it does not exist)."""
    try:
        return day.replace(year=day.year - years)
    except ValueError:
        return day.replace(year=day.year - years, day=28)


class Holding(BaseModel):
    """One position in the portfolio: a ticker and how many shares are held."""

    ticker: str = Field(pattern=TICKER_PATTERN)
    quantity: float = Field(gt=0, allow_inf_nan=False)


class PortfolioHistoryRequest(BaseModel):
    """The holdings whose combined value over time is wanted."""

    holdings: list[Holding] = Field(min_length=1, max_length=MAX_HOLDINGS)


class StartPricesRequest(BaseModel):
    """The tickers to price and the date the portfolio starts on."""

    tickers: list[Ticker] = Field(min_length=1, max_length=MAX_HOLDINGS)
    date: dt.date

    @field_validator("date")
    @classmethod
    def _within_the_price_window(cls, value: dt.date) -> dt.date:
        """Accepts dates from ten years ago up to today. A day of slack each way covers clients in other time zones."""
        today = dt.datetime.now(dt.UTC).date()
        earliest = _years_ago(today, MAX_LOOKBACK_YEARS) - dt.timedelta(days=1)
        if not earliest <= value <= today + dt.timedelta(days=1):
            raise ValueError(f"date must be within the last {MAX_LOOKBACK_YEARS} years and not in the future")
        return value
