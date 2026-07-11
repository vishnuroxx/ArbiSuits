import os
import re
import time
import datetime

import finnhub
from dotenv import load_dotenv

# Preferred shares (e.g. CMRE-PB) have no news of their own; it's filed under the
# common symbol. Strip the "-P<letter>" suffix so we fetch the company's news.
_PREFERRED_SUFFIX = re.compile(r"-P[A-Z]$")


class NewsClient:
    load_dotenv()
    API_KEY = os.getenv("FH_NEWS_APIKEY")
    
    def __init__(self):
        if not NewsClient.API_KEY:
            raise RuntimeError("Invalid API Key")

        self.client = finnhub.Client(NewsClient.API_KEY)

    def query(self, ticker: str, startDate, endDate):
        return self.client.company_news(ticker, _from=str(startDate), to=str(endDate))


class News:
    _cache: dict = {}
    _TTL = 3600

    @staticmethod
    def getNews(ticker: str, days: int):
        cached = News._cache.get((ticker, days))
        if cached and cached[0] > time.time():
            return cached[1]

        symbol = _PREFERRED_SUFFIX.sub("", ticker)
        endDate = datetime.datetime.today().date()
        startDate = endDate - datetime.timedelta(days)
        result = NewsClient().query(symbol, startDate, endDate)
        News._cache[(ticker, days)] = (time.time() + News._TTL, result)
        return result
