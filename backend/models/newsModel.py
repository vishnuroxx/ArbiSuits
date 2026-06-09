from pydantic import BaseModel

class NewsRequest(BaseModel):
    ticker : str 
    days : int