from fastapi import APIRouter, Depends, HTTPException, Request, Response
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import and_, select, text

from ..database.database import SessionLocal
from ..handlers import auth
from ..handlers.auth import get_current_user, verify_origin
from ..models.authModels import LoginRequest, RegisterRequest
from ..models.backtestingModels import AnalyseRequest
from ..models.databaseModels import BooleanMetric, KeyMetric, OverallMetric, QualitativeMetric
from ..models.newsModel import NewsRequest
from ..news.news import News
from ..utils import analyseAndStore

limiter = Limiter(key_func=get_remote_address)
router = APIRouter()

@router.post("/analyseTicker")
@limiter.limit("30/minute")
async def analyse(request: Request, req: AnalyseRequest):
    # req.settings is intentionally unused — reserved for future live analysis on cache miss.
    ticker : str = req.ticker

    # SQL Statements for querying data from tables
    keyMetricsStmt = select(KeyMetric.epv, KeyMetric.ev, KeyMetric.roic, KeyMetric.oroic, KeyMetric.margin_of_safety, KeyMetric.notes).where(KeyMetric.ticker_id == ticker).order_by(KeyMetric.valuation_date.desc())
    overallMetricsStmt = select(OverallMetric.current_market_cap, OverallMetric.roic, OverallMetric.invested_capital, OverallMetric.estimated_intangibles, OverallMetric.average_interest_expense, OverallMetric.average_ebit, OverallMetric.average_debt, OverallMetric.prevailing_debt, OverallMetric.adjusted_assets, OverallMetric.total_liabilities, OverallMetric.prevailing_equity, OverallMetric.prevailing_cash, OverallMetric.net_ppe, OverallMetric.net_working_capital, OverallMetric.owners_earnings, OverallMetric.maintenance_capex, OverallMetric.estimated_reproduction_value, OverallMetric.market_value).where(OverallMetric.ticker_id == ticker).order_by(OverallMetric.valuation_date.desc())
    booleanMetricsStmt = select(BooleanMetric.sufficient_current_ratio, BooleanMetric.sufficient_current_ratio_value, BooleanMetric.reasonable_price_to_earnings_ratio, BooleanMetric.reasonable_price_to_earnings_ratio_value, BooleanMetric.conservatively_financed, BooleanMetric.conservatively_financed_value,BooleanMetric.no_losses, BooleanMetric.no_losses_value, BooleanMetric.consistent_growth, BooleanMetric.consistent_growth_value).where(BooleanMetric.ticker_id == ticker).order_by(BooleanMetric.valuation_date.desc())
    qualitativeMetricsStmt = select(QualitativeMetric.company_name, QualitativeMetric.description, QualitativeMetric.sector).where(QualitativeMetric.ticker_id == ticker).order_by(QualitativeMetric.valuation_date.desc())

    async with SessionLocal() as db:
        keyMetricsQuery = await db.execute(keyMetricsStmt)
        overallMetricsQuery = await db.execute(overallMetricsStmt)
        booleanMetricsQuery = await db.execute(booleanMetricsStmt)
        qualitativeMetricsQuery = await db.execute(qualitativeMetricsStmt)

    # one metric present => all are; absent => ticker not analysed yet (live analysis is offline-only)
    keyMetrics = keyMetricsQuery.mappings().first()
    if keyMetrics is None:
        await analyseAndStore(ticker)
    
    async with SessionLocal() as db:
        keyMetricsQuery = await db.execute(keyMetricsStmt)
        overallMetricsQuery = await db.execute(overallMetricsStmt)
        booleanMetricsQuery = await db.execute(booleanMetricsStmt)
        qualitativeMetricsQuery = await db.execute(qualitativeMetricsStmt)

    keyMetrics = keyMetricsQuery.mappings().first()

    return {
        "keyMetrics": keyMetrics,
        "overallMetrics": overallMetricsQuery.mappings().first(),
        "booleanMetrics": booleanMetricsQuery.mappings().first(),
        "qualitativeMetrics": qualitativeMetricsQuery.mappings().first(),
    }


@router.post("/companyNews")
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


@router.post("/auth/register", dependencies=[Depends(verify_origin)])
@limiter.limit("5/minute")
async def register(request: Request, response: Response, req: RegisterRequest):
    return await auth.register(req, response)


@router.post("/auth/login", dependencies=[Depends(verify_origin)])
@limiter.limit("10/minute")
async def login(request: Request, response: Response, req: LoginRequest):
    return await auth.login(req, response)


@router.post("/auth/logout", dependencies=[Depends(verify_origin)])
async def logout(response: Response):
    return auth.logout(response)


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
