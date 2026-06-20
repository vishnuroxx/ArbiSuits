import os

from dotenv import load_dotenv

load_dotenv()

SEC_EMAIL = os.getenv("SEC_EMAIL")
TINYFISH_API_KEY = os.getenv("TINYFISH_API_KEY")
FMP_APIKEY = os.getenv("FMP_APIKEY")
FH_NEWS_APIKEY=os.getenv("FH_NEWS_APIKEY")
