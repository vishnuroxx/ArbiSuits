from fastapi import APIRouter
from models.backtestingModels import AnalyseRequest
from models.newsModel import NewsRequest
from news.news import News
from backend.backtester.orbitalBacktesting import analyser
from screener.screener import run as run_screener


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
