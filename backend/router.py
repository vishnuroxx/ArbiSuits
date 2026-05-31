from fastapi import FastAPI
from orbitalBacktesting import anaylser
from enum import Enum
from models import Settings, AnalyseRequest


app = FastAPI()

class testEnum(Enum):
    TESTDATA = 2
    DONKEY = 3



@app.post("/analyseTicker")
def analyse(req : AnalyseRequest):
    return  anaylser(req.ticker, req.settings)    

@app.get("/test")
def test():
    testEnum.TEST = 4
    print(testEnum.TEST)
    return {}
