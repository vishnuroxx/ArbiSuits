from pydantic import BaseModel, Field


class Settings(BaseModel):
        taxRate : float = Field(0.22, ge=0, le=0.9) # generic tax rate
        costOfEquity : float = Field(0.10, ge=0.01, le=1) # generic cost of equity
        RNDmultiplier : int = Field(10, ge=0, le=100)
        SGAmultiplier : int = Field(5, ge=0, le=100)
        currentRatioSensitivity : float = Field(1.5, ge=0, le=10)
        priceToEarningsRatioSensitivity : int = Field(30, ge=0, le=100)
        debtToAssetsRatio : float = Field(0.25, ge=0, le=1)

class AnalyseRequest(BaseModel):
        ticker : str = Field(pattern=r"^[A-Za-z.\-]{1,10}$")
        settings : Settings
