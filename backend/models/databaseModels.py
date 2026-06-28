from datetime import date, datetime
from uuid import UUID

from sqlalchemy import Date, DateTime, Text, Numeric, func, text, BOOLEAN
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PgUUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(PgUUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    username: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[date] = mapped_column(Date, nullable=False, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class KeyMetric(Base):
    __tablename__ = "key_metrics"
    ticker_id: Mapped[str] = mapped_column(Text, primary_key=True)
    valuation_date: Mapped[date] = mapped_column(Date)
    epv: Mapped[int] = mapped_column(Numeric)
    ev: Mapped[int] = mapped_column(Numeric)
    roic: Mapped[float] = mapped_column(Numeric)
    oroic: Mapped[float] = mapped_column(Numeric)
    margin_of_safety: Mapped[float] = mapped_column(Numeric)
    notes: Mapped[dict | None] = mapped_column(JSONB)


class BooleanMetric(Base):
    __tablename__ = "boolean_metrics"
    ticker_id: Mapped[str] = mapped_column(Text, primary_key=True)
    valuation_date: Mapped[date] = mapped_column(Date, primary_key=True)
    
    sufficient_current_ratio: Mapped[bool] = mapped_column(BOOLEAN)
    sufficient_current_ratio_value: Mapped[float | None] = mapped_column(Numeric)
    reasonable_price_to_earnings_ratio: Mapped[bool] = mapped_column(BOOLEAN)
    reasonable_price_to_earnings_ratio_value: Mapped[float | None] = mapped_column(Numeric)
    conservatively_financed: Mapped[bool] = mapped_column(BOOLEAN)
    conservatively_financed_value: Mapped[float | None] = mapped_column(Numeric)
    no_losses: Mapped[bool] = mapped_column(BOOLEAN)
    no_losses_value: Mapped[date | None] = mapped_column(Date)
    consistent_growth: Mapped[bool] = mapped_column(BOOLEAN)
    consistent_growth_value: Mapped[float | None] = mapped_column(Numeric)


class OverallMetric(Base):
    __tablename__ = "overall_metrics"
    ticker_id: Mapped[str] = mapped_column(Text, primary_key=True)
    valuation_date: Mapped[date] = mapped_column(Date, primary_key=True)

    current_market_cap: Mapped[int] = mapped_column(Numeric)
    roic: Mapped[float] = mapped_column(Numeric)
    invested_capital: Mapped[int] = mapped_column(Numeric)
    estimated_intangibles: Mapped[int] = mapped_column(Numeric)
    average_interest_expense: Mapped[int] = mapped_column(Numeric)
    average_ebit: Mapped[int] = mapped_column(Numeric)
    average_debt: Mapped[int] = mapped_column(Numeric)
    prevailing_debt: Mapped[int] = mapped_column(Numeric)
    adjusted_assets: Mapped[int] = mapped_column(Numeric)
    total_liabilities: Mapped[int] = mapped_column(Numeric)
    prevailing_equity: Mapped[int] = mapped_column(Numeric)
    prevailing_cash: Mapped[int] = mapped_column(Numeric)
    net_ppe: Mapped[int] = mapped_column(Numeric)
    net_working_capital: Mapped[int] = mapped_column(Numeric)
    owners_earnings: Mapped[int] = mapped_column(Numeric)
    maintenance_capex: Mapped[int] = mapped_column(Numeric)
    estimated_reproduction_value: Mapped[int] = mapped_column(Numeric)
    market_value: Mapped[int] = mapped_column(Numeric)


class QualitativeMetric(Base):
    __tablename__ = "qualitative_metrics"
    ticker_id: Mapped[str] = mapped_column(Text, primary_key=True)
    valuation_date: Mapped[date] = mapped_column(Date, primary_key=True)

    company_name: Mapped[str] = mapped_column(Text)
    description: Mapped[str] = mapped_column(Text)
    sector: Mapped[str]  = mapped_column(Text)

    #Screner Flag to filter only screener stocks
    is_screener: Mapped[bool] = mapped_column(BOOLEAN, server_default="true")

