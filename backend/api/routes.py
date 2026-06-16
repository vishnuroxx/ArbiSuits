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
def analyse(req: AnalyseRequest):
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
