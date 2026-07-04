import os
import time
from dotenv import load_dotenv
import finnhub
import datetime

class NewsClient:
    load_dotenv()
    API_KEY = os.getenv("FH_NEWS_APIKEY")
    
    def __init__(self):
        if not NewsClient.API_KEY:
            raise RuntimeError("Invalid API Key")

        self.client = finnhub.Client(NewsClient.API_KEY)

    
    def query(self, ticker : str, startDate: str , endDate : str):
        
        return self.client.company_news(ticker, _from=startDate, to=endDate)


class News:
    _cache: dict = {}
    _TTL = 3600

    @staticmethod
    def getNews(ticker: str, days: int):
        cached = News._cache.get((ticker, days))
        if cached and cached[0] > time.time():
            return cached[1]

        endDate = datetime.datetime.today().date()
        startDate = endDate - datetime.timedelta(days)
        result = NewsClient().query(ticker, startDate, endDate)
        News._cache[(ticker, days)] = (time.time() + News._TTL, result)
        return result
