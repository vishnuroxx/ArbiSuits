from pydantic import BaseModel


class Settings(BaseModel):
        taxRate : float = 0.38 # generic tax rate
        costOfEquity : float = 0.10 # generic cost of equity 
        RNDmultiplier : int = 10
        SGAmultiplier : int = 5
        currentRatioSensitivity : float = 1.5
        priceToEarningsRatioSensitivity : int = 30
        debtToAssetsRatio : float = 0.25

class AnalyseRequest(BaseModel):
        ticker : str
        settings : Settings