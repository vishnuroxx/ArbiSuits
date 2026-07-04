from pydantic import BaseModel, Field

MAX_NEWS_WINDOW_DAYS = 30

class NewsRequest(BaseModel):
    ticker : str = Field(pattern=r"^[A-Za-z.\-]{1,10}$")
    days : int = Field(ge=1, le=MAX_NEWS_WINDOW_DAYS)
