from datetime import date, datetime
from uuid import UUID

from sqlalchemy import Date, DateTime, ForeignKey, Text, Numeric, func, text, BOOLEAN, TEXT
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
    tokens_valid_from: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class UserSettings(Base):
    __tablename__ = "user_settings"
    user_id: Mapped[UUID] = mapped_column(PgUUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)

    tax_rate: Mapped[float] = mapped_column(Numeric(8, 4), nullable=False)
    cost_of_equity: Mapped[float] = mapped_column(Numeric(8, 4), nullable=False)
    rnd_multiplier: Mapped[int] = mapped_column(Numeric, nullable=False)
    sga_multiplier: Mapped[int] = mapped_column(Numeric, nullable=False)
    current_ratio_sensitivity: Mapped[float] = mapped_column(Numeric(8, 4), nullable=False)
    pe_ratio_sensitivity: Mapped[int] = mapped_column(Numeric, nullable=False)
    debt_to_assets_ratio: Mapped[float] = mapped_column(Numeric(8, 4), nullable=False)
    
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())


class KeyMetric(Base):
    __tablename__ = "key_metrics"
    ticker_id: Mapped[str] = mapped_column(Text, primary_key=True)
    valuation_date: Mapped[date] = mapped_column(Date, primary_key=True)
    
    epv: Mapped[int] = mapped_column(Numeric)
    ev: Mapped[int] = mapped_column(Numeric)
    roic: Mapped[float] = mapped_column(Numeric)
    oroic: Mapped[float] = mapped_column(Numeric)
    margin_of_safety: Mapped[float] = mapped_column(Numeric)
  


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

    share_buy_backs: Mapped[bool] = mapped_column(BOOLEAN)
    share_buy_backs_value: Mapped[int | None] = mapped_column(Numeric)

    sufficient_earnings_yield: Mapped[bool] = mapped_column(BOOLEAN) 
    sufficient_earnings_yield_value: Mapped[int | None] = mapped_column(TEXT) 



class OverallMetric(Base):
    __tablename__ = "overall_metrics"
    ticker_id: Mapped[str] = mapped_column(Text, primary_key=True)
    valuation_date: Mapped[date] = mapped_column(Date, primary_key=True)


    estimated_reproduction_value: Mapped[int] = mapped_column(Numeric)
    estimated_intangibles: Mapped[int] = mapped_column(Numeric)
    average_gross_margins: Mapped[float] = mapped_column(Numeric)
    return_on_equity: Mapped[float] = mapped_column(Numeric)
    average_eps_growth: Mapped[int] = mapped_column(Numeric)
    average_dividend_yield: Mapped[float] = mapped_column(Numeric)



class QualitativeMetric(Base):
    __tablename__ = "qualitative_metrics"
    ticker_id: Mapped[str] = mapped_column(Text, primary_key=True)
    valuation_date: Mapped[date] = mapped_column(Date, primary_key=True)

    company_name: Mapped[str] = mapped_column(Text)
    description: Mapped[str] = mapped_column(Text)
    sector: Mapped[str]  = mapped_column(Text)

    #Screner Flag to filter only screener stocks
    is_screener: Mapped[bool] = mapped_column(BOOLEAN, server_default="true")

