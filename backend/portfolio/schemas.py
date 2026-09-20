"""Request models for the portfolio endpoints."""

from __future__ import annotations

from pydantic import BaseModel, Field

MAX_HOLDINGS = 50
TICKER_PATTERN = r"^[A-Za-z.\-]{1,10}$"


class Holding(BaseModel):
    """One position in the portfolio: a ticker and how many shares are held."""

    ticker: str = Field(pattern=TICKER_PATTERN)
    quantity: float = Field(gt=0, allow_inf_nan=False)


class PortfolioHistoryRequest(BaseModel):
    """The holdings whose combined value over time is wanted."""

    holdings: list[Holding] = Field(min_length=1, max_length=MAX_HOLDINGS)
