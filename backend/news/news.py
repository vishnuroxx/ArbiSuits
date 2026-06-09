import os 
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
        return self.client.company_news(ticker, startDate, endDate)
    



class News: 
    @staticmethod
    def getNews(ticker : str, days: int):
        endDate : str = datetime.datetime.today().date()
        startDate : str = endDate - datetime.timedelta(days)
        return NewsClient().query(ticker, startDate, endDate)

