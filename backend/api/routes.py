import asyncio
import logging

from fastapi import APIRouter, Depends, HTTPException, Path, Request, Response
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import and_, select, text

from ..backtester.financials import getFinancials
from ..backtester.orbitalBacktesting import FMClient, analyser
from ..database.database import SessionLocal
from ..handlers import auth
from ..handlers.auth import get_current_user, verify_origin
from ..models.authModels import LoginRequest, RegisterRequest
from ..models.backtestingModels import AnalyseRequest, Settings
from ..models.databaseModels import BooleanMetric, KeyMetric, OverallMetric, QualitativeMetric, UserSettings
from ..models.newsModel import NewsRequest
from ..news.news import News
from ..portfolio.schemas import PortfolioHistoryRequest, StartPricesRequest
from ..portfolio.sources import (
    PriceHistoryError,
    QuoteProviderError,
    fetch_finnhub_quote,
    fetch_portfolio_history,
    fetch_spy_history,
    fetch_start_prices,
)
from ..utils import analyseAndStore, resultToResponse

logger = logging.getLogger(__name__)
limiter = Limiter(key_func=get_remote_address)
router = APIRouter()

@router.post("/analyseTicker", dependencies=[Depends(get_current_user)])
@limiter.limit("30/minute")
async def analyse(request: Request, req: AnalyseRequest):
    ticker : str = req.ticker

    if req.settings != Settings():
        result = await asyncio.to_thread(analyser, ticker, req.settings)
        if result is None:
            raise HTTPException(422, f"Couldn't value {ticker} — its key metrics are missing or incomplete.")
        return resultToResponse(result)

    # SQL Statements for querying data from tables
    keyMetricsStmt = select(KeyMetric.epv, KeyMetric.ev, KeyMetric.roic, KeyMetric.oroic, KeyMetric.margin_of_safety).where(KeyMetric.ticker_id == ticker).order_by(KeyMetric.valuation_date.desc())
    overallMetricsStmt = select(OverallMetric.estimated_reproduction_value, OverallMetric.estimated_intangibles, OverallMetric.average_gross_margins, OverallMetric.return_on_equity, OverallMetric.average_eps_growth, OverallMetric.average_dividend_yield).where(OverallMetric.ticker_id == ticker).order_by(OverallMetric.valuation_date.desc())
    booleanMetricsStmt = select(BooleanMetric.sufficient_current_ratio, BooleanMetric.sufficient_current_ratio_value, BooleanMetric.reasonable_price_to_earnings_ratio, BooleanMetric.reasonable_price_to_earnings_ratio_value, BooleanMetric.conservatively_financed, BooleanMetric.conservatively_financed_value,BooleanMetric.no_losses, BooleanMetric.no_losses_value, BooleanMetric.share_buy_backs, BooleanMetric.share_buy_backs_value, BooleanMetric.sufficient_earnings_yield, BooleanMetric.sufficient_earnings_yield_value).where(BooleanMetric.ticker_id == ticker).order_by(BooleanMetric.valuation_date.desc())
    qualitativeMetricsStmt = select(QualitativeMetric.company_name, QualitativeMetric.description, QualitativeMetric.sector).where(QualitativeMetric.ticker_id == ticker).order_by(QualitativeMetric.valuation_date.desc())

    async with SessionLocal() as db:
        keyMetricsQuery = await db.execute(keyMetricsStmt)
        overallMetricsQuery = await db.execute(overallMetricsStmt)
        booleanMetricsQuery = await db.execute(booleanMetricsStmt)
        qualitativeMetricsQuery = await db.execute(qualitativeMetricsStmt)

    # one metric present => all are; absent => ticker not analysed yet (live analysis is offline-only)
    keyMetrics = keyMetricsQuery.mappings().first()
    if keyMetrics is None:
        await analyseAndStore(ticker, True)

    async with SessionLocal() as db:
        keyMetricsQuery = await db.execute(keyMetricsStmt)
        overallMetricsQuery = await db.execute(overallMetricsStmt)
        booleanMetricsQuery = await db.execute(booleanMetricsStmt)
        qualitativeMetricsQuery = await db.execute(qualitativeMetricsStmt)

    keyMetrics = keyMetricsQuery.mappings().first()
    if keyMetrics is None:
        raise HTTPException(422, f"Couldn't value {ticker} — its key metrics are missing or incomplete.")

    return {
        "keyMetrics": keyMetrics,
        "overallMetrics": overallMetricsQuery.mappings().first(),
        "booleanMetrics": booleanMetricsQuery.mappings().first(),
        "qualitativeMetrics": qualitativeMetricsQuery.mappings().first(),
    }


_ticker_cache: dict[str, bool] = {}

@router.get("/validateTicker/{ticker}", dependencies=[Depends(get_current_user)])
@limiter.limit("30/minute")
async def validate_ticker(request: Request, ticker: str = Path(pattern=r"^[A-Za-z.\-]{1,10}$")):
    """Cheap existence check so the frontend can reject fake tickers before a full analysis."""
    t = ticker.upper()
    if t not in _ticker_cache:
        try:
            matches = await asyncio.to_thread(FMClient().search, f"search-symbol?query={t}")
            _ticker_cache[t] = any(m.get("symbol") == t for m in matches)
        except Exception:
            return {"valid": True}
    return {"valid": _ticker_cache[t]}


@router.get("/financials/{ticker}", dependencies=[Depends(get_current_user)])
@limiter.limit("30/minute")
async def financials(request: Request, ticker: str = Path(pattern=r"^[A-Za-z.\-]{1,10}$")):
    """Annual income / balance / cash flow statements for the Financials section."""
    return await asyncio.to_thread(getFinancials, ticker.upper())


@router.get("/portfolio/spyHistory", dependencies=[Depends(verify_origin)])
@limiter.limit("10/minute")
async def spy_history(request: Request):
    """10-year daily SPY close prices for the Stock Graph Returns component. Public market data — no auth required."""
    return await fetch_spy_history()


@router.post("/portfolio/history", dependencies=[Depends(verify_origin)])
@limiter.limit("10/minute")
async def portfolio_history(request: Request, body: PortfolioHistoryRequest):
    """10-year daily total value of the given holdings, oldest first, for the portfolio line on the chart.

    A ticker Yahoo has no data for is invalid and counts as zero. A 502 means Yahoo could not be reached.
    """
    try:
        return await fetch_portfolio_history(body.holdings)
    except PriceHistoryError as exc:
        logger.warning("Portfolio history failed: %s", exc)
        raise HTTPException(502, "Couldn't load price history right now. Please try again.")


@router.post("/portfolio/prices", dependencies=[Depends(verify_origin)])
@limiter.limit("20/minute")
async def portfolio_prices(request: Request, body: StartPricesRequest):
    """Each ticker's close on the portfolio's start date and its latest close, for profit and loss.

    A ticker Yahoo has no data for maps to null. A ticker that did not trade near the start date has a
    null startPrice. A 502 means Yahoo could not be reached.
    """
    try:
        return {"prices": await fetch_start_prices(body.tickers, body.date)}
    except PriceHistoryError as exc:
        logger.warning("Start prices failed: %s", exc)
        raise HTTPException(502, "Couldn't load prices right now. Please try again.")


@router.get("/portfolio/quote/{ticker}", dependencies=[Depends(verify_origin)])
@limiter.limit("30/minute")
async def portfolio_quote(request: Request, ticker: str = Path(pattern=r"^[A-Za-z.\-]{1,10}$")):
    """Live last price for a security being added to the portfolio.

    The price is null when the ticker is unknown. A 502 means the quote provider could not answer.
    """
    try:
        price = await fetch_finnhub_quote(ticker.upper())
    except QuoteProviderError as exc:
        logger.warning("Quote provider failed for %s: %s", ticker.upper(), exc)
        raise HTTPException(502, "Couldn't check the price right now. Please try again.")
    return {"price": price}


@router.post("/companyNews", dependencies=[Depends(verify_origin)])
@limiter.limit("10/minute")
def getNews(request: Request, req: NewsRequest):
    return News.getNews(req.ticker, req.days)


@router.get("/getScreenerData")
@limiter.limit("30/minute")
async def get_screener_data(request: Request):
    stmt = (
        select(KeyMetric.ticker_id, QualitativeMetric.company_name, KeyMetric.margin_of_safety)
                        .select_from(KeyMetric)
                        .join(QualitativeMetric, and_(KeyMetric.ticker_id == QualitativeMetric.ticker_id, KeyMetric.valuation_date == QualitativeMetric.valuation_date))
                        .where(QualitativeMetric.is_screener == True)
                        .order_by(KeyMetric.margin_of_safety.desc())
    )

    async with SessionLocal() as db:
        query = await db.execute(stmt)



    return [row._asdict() for row in query]


@router.get("/settings")
async def get_settings(user=Depends(get_current_user)):
    async with SessionLocal() as db:
        row = await db.get(UserSettings, user.id)
    if row is None:
        return Settings()
    return Settings(
        taxRate=row.tax_rate,
        costOfEquity=row.cost_of_equity,
        RNDmultiplier=row.rnd_multiplier,
        SGAmultiplier=row.sga_multiplier,
        currentRatioSensitivity=row.current_ratio_sensitivity,
        priceToEarningsRatioSensitivity=row.pe_ratio_sensitivity,
        debtToAssetsRatio=row.debt_to_assets_ratio,
    )


@router.put("/settings", dependencies=[Depends(verify_origin)])
async def put_settings(req: Settings, user=Depends(get_current_user)):
    async with SessionLocal() as db:
        await db.merge(UserSettings(
            user_id=user.id,
            tax_rate=req.taxRate,
            cost_of_equity=req.costOfEquity,
            rnd_multiplier=req.RNDmultiplier,
            sga_multiplier=req.SGAmultiplier,
            current_ratio_sensitivity=req.currentRatioSensitivity,
            pe_ratio_sensitivity=req.priceToEarningsRatioSensitivity,
            debt_to_assets_ratio=req.debtToAssetsRatio,
        ))
        await db.commit()
    return req


@router.post("/auth/register", dependencies=[Depends(verify_origin)])
@limiter.limit("5/minute")
async def register(request: Request, response: Response, req: RegisterRequest):
    return await auth.register(req, response)


@router.post("/auth/login", dependencies=[Depends(verify_origin)])
@limiter.limit("10/minute")
async def login(request: Request, response: Response, req: LoginRequest):
    return await auth.login(req, response)


@router.post("/auth/logout", dependencies=[Depends(verify_origin)])
async def logout(request: Request, response: Response):
    return await auth.logout(request, response)


@router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return auth.me(user)


@router.get("/test")
def test():
    return {}


@router.get("/health")
async def health():
    async with SessionLocal() as db:
        await db.execute(text("SELECT 1"))
    return {"status": "ok"}
