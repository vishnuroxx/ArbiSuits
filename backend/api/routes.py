from fastapi import APIRouter
from ..models.backtestingModels import AnalyseRequest
from ..models.newsModel import NewsRequest
from ..news.news import News
from ..backtester.orbitalBacktesting import analyser
from ..screener.screener import run as run_screener
from ..database.database import SessionLocal
from ..models.databaseModels import KeyMetric, OverallMetric, BooleanMetric, QualitativeMetric
from sqlalchemy import select, and_


router = APIRouter()


@router.post("/analyseTicker")
async def analyse(req: AnalyseRequest):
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

    if keyMetricsQuery: # if one metric is none -> data is non-existent. we are using all data is available if one is available
        # convert query results to a single dictionary object
        keyMetrics = keyMetricsQuery.mappings().first()
        overallMetrics = overallMetricsQuery.mappings().first()
        booleanMetrics = booleanMetricsQuery.mappings().first()
        qualitativeMetrics = qualitativeMetricsQuery.mappings().first()
        print({"keyMetrics" : keyMetrics,
                 "overallMetrics" : overallMetrics,
                 "booleanMetrics" : booleanMetrics,
                 "qualitativeMetrics" : qualitativeMetrics})
        return ({"keyMetrics" : keyMetrics,
                 "overallMetrics" : overallMetrics,
                 "booleanMetrics" : booleanMetrics,
                 "qualitativeMetrics" : qualitativeMetrics})
    else:
        return analyser(req.ticker, req.settings)


@router.post("/companyNews")
def getNews(req: NewsRequest):
    return News.getNews(req.ticker, req.days)
    


@router.get("/test")
def test():
    return {}


@router.get("/screenTickers")
async def screen_tickers():
    return {"tickers": await run_screener()}

@router.get("/getScreenerData")
async def screen_tickers():
    stmt = (
        select(KeyMetric.ticker_id, QualitativeMetric.company_name, KeyMetric.margin_of_safety)
                        .select_from(KeyMetric)
                        .join(QualitativeMetric, and_(KeyMetric.ticker_id == QualitativeMetric.ticker_id, KeyMetric.valuation_date == QualitativeMetric.valuation_date))
                        .order_by(KeyMetric.margin_of_safety.desc())
    )

    async with SessionLocal() as db:
        query = await db.execute(stmt) 

    return [row._asdict() for row in query]
