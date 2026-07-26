#IMPORTS
import os
import requests
from dotenv import load_dotenv
from dataclasses import dataclass
from ..models.backtestingModels import Settings
from fredapi import Fred
from currency_converter import CurrencyConverter
from google import genai

load_dotenv() # load env variables

# custom exception
class FmpUrlException(Exception):


    def __init__(self, *args):
        super().__init__(*args)


PROVIDER_ERRORS = {
    401: "FMP API Key Expired",
    402: "FMP Free Plan",
    403: "FMP API Key Expired",
    429: "Too many requests (FMP Rate Limit Hit)",
}


class ProviderError(Exception):
    """FMP blocked us (expired key, free plan, or rate limit)."""


# metric class
@dataclass
class Metric:
    def __init__(self, name : str, value, note : str = "NIL"):
        self.name = name
        self.value = value
        self.note = note 

    def __repr__(self):
        return "<Metric : "  + self.name + " | " + str(self.value) + " | " + self.note + ">"  

class FredClient():
    _client = None

    @classmethod
    def _get_client(cls) -> Fred:
        if cls._client is None:
            cls._client = Fred(api_key=os.getenv("FRED_APIKEY"))
        return cls._client

    @staticmethod
    def getAaaYieldLatest() -> float:
        return FredClient._get_client().get_series('AAA').iloc[-1]

  
# Financial Modelling API
class FMClient():
    #API KEY SET-UP
    FMP_APIKEY = os.getenv("FMP_APIKEY")
    FMP_BASE_URL = "https://financialmodelingprep.com/stable/"
    ERROR_CODES = { 500: "Internal Server Error",
                    400 : "Bad Url"}
    LIMIT = 5
    TIMEOUT = (5, 15)  # (connect, read) seconds

    def __init__(self):
        if not FMClient.FMP_APIKEY:
            raise RuntimeError("FMP_APIKEY is missing from .env")


    def search(self, query : str) -> list:
        response = requests.get(FMClient.FMP_BASE_URL
                            + query
                            + "&apikey=" + FMClient.FMP_APIKEY,
                            timeout=FMClient.TIMEOUT )
        
        if(response.status_code == 200):
            return response.json()
        elif response.status_code in PROVIDER_ERRORS:
            raise ProviderError(PROVIDER_ERRORS[response.status_code])
        else:
            raise FmpUrlException(FMClient.ERROR_CODES.get(response.status_code, "") + ": " + query)

# Exception handling helper functions
def get_index(arr : list, idx : int): # returns value of array at valid index. Otherwise return None
    try:
        return arr[0]
    except Exception as e:
        return None


# Conversion to class
class StockAnalysis:
    def __init__(self, symbol : str, client : FMClient, settings : Settings):
        self.symbol = symbol # ticker symbol

        self.metrics = {} 
        self.booleanMetrics = {}
        self.keyMetrics = {}
        self.qualitativeMetrics = {}

        self.client = client
        self.taxRate = settings.taxRate
        self.costOfEquity = settings.costOfEquity 
        self.__RNDmultiplier = settings.RNDmultiplier
        self.__SGAmultiplier = settings.SGAmultiplier
        self.__currentRatioSensitivity = settings.currentRatioSensitivity
        self.__priceToEarningsRatioSensitivity = settings.priceToEarningsRatioSensitivity
        self.__debtToAssetsRatio = settings.debtToAssetsRatio

        # data 
        self.balanceSheets = client.search("balance-sheet-statement?symbol=" + self.symbol + "&limit=" + str(self.client.LIMIT) + '&period=annual')
        self.incomeStatements = client.search("income-statement?symbol=" + self.symbol + "&limit=" + str(self.client.LIMIT) + '&period=annual')
        self.ownersEarningStatements = client.search("owner-earnings?symbol=" + self.symbol + "&limit=" + str(self.client.LIMIT * 4)) # Quarterly values available only so you have to multiply by 4
        self.financialStatementsGrowth = client.search("financial-growth?symbol="+ self.symbol + "&limit=" + str(self.client.LIMIT * 2) + '&period=annual')
        self.cashflowStatements = client.search("cash-flow-statement?symbol="+ self.symbol + "&limit=" + str(self.client.LIMIT) + '&period=annual')
        self.dividendsData = client.search("dividends?symbol=" + self.symbol + "&limit=" + str(self.client.LIMIT * 4))
        self.financialRatios = client.search("ratios?symbol=" + self.symbol)

        self.fmpKeyMetrics = get_index(client.search("key-metrics?symbol=" + self.symbol + '&period=annual'), 0)
        self.companyProfile = get_index(client.search("profile?symbol=" + self.symbol), 0)
        self.enterpriseValues = get_index(client.search("enterprise-values?symbol=" + self.symbol + '&period=annual'), 0)

    #Set up url
    # Helper functions
    def _calculateInvestedCapital(self) -> int:
        return (self.balanceSheets[0]["totalEquity"] 
                + self.balanceSheets[0]["totalDebt"]
                - self.balanceSheets[0]["cashAndCashEquivalents"])
    
    def _calculateWACC(self) -> float:
        avgDebt : float = self._findAvg(self.balanceSheets, "totalDebt")
        if avgDebt == 0:  # no debt financing => WACC is simply the cost of equity
            return self.costOfEquity
        interestRate : float = self._findAvg(self.incomeStatements, "interestExpense") / avgDebt
        total : float = self.calculateReproductionCost()
        debt : float = self.balanceSheets[0]["totalDebt"]
        equity : float = total - debt
        
        WACC : float = (equity/total) * self.costOfEquity + (debt/total) * interestRate * (1 - self.taxRate)
        return WACC
    
    def _findTotal(self, data : dict, varName : str): # helper function
        result = 0

        for i in range(len(data)): 
            result += data[i][varName]

        return result

    def _findAvg(self, data : dict, varName : str): # helper function
        if not data:  # e.g. a non-dividend payer has no dividend history -> its average is simply 0
            return 0.0
        return round(self._findTotal(data, varName)/len(data), 2)
    
    def _deltaPercentage(self, a, b):
        return round(((b - a)/a) * 100, 2)

    def convertCurrency(self, value : float) -> float:
            '''Converts any USD currency to Reported Currency on Balance Sheet'''
            if self.balanceSheets[0]['reportedCurrency'] != "USD":
                try:
                    return CurrencyConverter().convert(value,'USD', self.balanceSheets[0]['reportedCurrency'])
                except ValueError:
                    
                    client = genai.Client(api_key=os.getenv('GEMINI_APIKEY')) 
                    return value * float(client.interactions.create(model="gemini-3.6-flash",
                                        input=f"Give me the ratio to convert USD to {self.balanceSheets[0]['reportedCurrency']}. Just give me the number").output_text) 
            else:
                return value
            
            

  

    # Quality Check
    def currentRatioCheck(self):
        self.booleanMetrics["Sufficient Current Ratio"] = [self.financialRatios[0]["currentRatio"] > self.__currentRatioSensitivity, self.financialRatios[0]["currentRatio"]]

    def peRatioCheck(self):
        self.booleanMetrics["Reasonable Price to Earnings Ratio"] = [self.financialRatios[0]["priceToEarningsRatio"] <= self.__priceToEarningsRatioSensitivity, 
                                                self.financialRatios[0]["priceToEarningsRatio"]]
    def debtRatioCheck(self):
        self.booleanMetrics["Conservatively Financed"] = [self.financialRatios[0]["debtToAssetsRatio"] < self.__debtToAssetsRatio, 
                                                self.financialRatios[0]["debtToAssetsRatio"]]
        
    def noLossesCheck(self):
        for incomeStatement in self.incomeStatements:
            if incomeStatement["netIncome"] < 0:
                self.booleanMetrics["No Losses"] = [False, incomeStatement["date"]]
                return
        self.booleanMetrics["No Losses"] = [True, None] 
                
    def earningsYieldCheck(self):
        aaaYield = FredClient.getAaaYieldLatest().item()
        earningsYield = round((self._findAvg(self.incomeStatements, "eps") / self.enterpriseValues["stockPrice"]) * 100, 2)
        self.booleanMetrics["Sufficient Earnings Yield"] = [earningsYield > 2 * aaaYield, f"Current AAA Yield = {aaaYield}%. Earnings Yield = {earningsYield}%"]

    def stockRepurchaseCheck(self):
        self.booleanMetrics["Share Buybacks"] = [self._findAvg(self.cashflowStatements, "commonStockRepurchased") < 0, None]

    # Key Values 
    def calculateROIC(self):
        self.keyMetrics["ROIC"] = self.fmpKeyMetrics["returnOnInvestedCapital"]


    def calculateOROIC(self):
        ownersEarnings : int = self._findAvg(self.ownersEarningStatements, "ownersEarnings") * 4 # quarterly avg * 4 -> yearly average
        investedCapital : int = self._calculateInvestedCapital()
        EconomicNOPAT : float  = ownersEarnings * (1 - self.taxRate)
        self.keyMetrics["OROIC"] = round(EconomicNOPAT / investedCapital, 2) 
        

    def calculateMarginOfSafety(self):
        def calculateEPV(): 
            WACC : float = self._calculateWACC() 
            ownersEarnings : float = self._findAvg(self.ownersEarningStatements, "ownersEarnings") * 4 # quarterly avg * 4 -> yearly average
            self.keyMetrics["EPV"] = ownersEarnings / WACC
        
            
        def calculateEV():
            cash : float = self.balanceSheets[0]["cashAndCashEquivalents"]
            debt : float = self.balanceSheets[0]["totalDebt"]
            mktCap : float = self.convertCurrency(self.companyProfile["marketCap"])
            self.keyMetrics["EV"] = mktCap + debt - cash
        
        calculateEPV()
        calculateEV()
        self.keyMetrics["Margin of Safety"] = self._deltaPercentage(self.keyMetrics["EV"], self.keyMetrics["EPV"]) / 100

    # Qualitative 
    def getBasicInformation(self):
        self.qualitativeMetrics["Company Name"] = self.companyProfile["companyName"]
        self.qualitativeMetrics["Description"] = self.companyProfile["description"]
        self.qualitativeMetrics["Sector"] = self.companyProfile["sector"]

    # Supplementary 
    def calculateReproductionCost(self) -> float:
        adjustedAssets = (self.balanceSheets[0]["totalAssets"] \
                        - 0.2 * self.balanceSheets[0]["accountsReceivables"] \
                        - self.balanceSheets[0]["goodwill"] \
                        - (self.balanceSheets[0]["totalPayables"] 
                            + self.balanceSheets[0]["accruedExpenses"] 
                                    + self.balanceSheets[0]["deferredRevenue"]))
        
        intangibles = (self._findAvg(self.incomeStatements, "researchAndDevelopmentExpenses") * self.__RNDmultiplier
                    + self._findAvg(self.incomeStatements, "sellingGeneralAndAdministrativeExpenses") * self.__SGAmultiplier)

        self.metrics["Reproduction Value"] = adjustedAssets + intangibles
        self.metrics["Estimated Intangibles"] = intangibles

        return adjustedAssets + intangibles
    
    def calculateAverageGrowth(self):
        self.metrics["Average EPS Growth"] =  self._findAvg(self.financialStatementsGrowth, "epsgrowth")
    
    def getDividendYield(self):
        self.metrics["Average Dividend Yield"] = round(self._findAvg(self.dividendsData, "yield") / 100, 2)

    def getROE(self):
        self.metrics["Return on Equity"] = self.fmpKeyMetrics["returnOnEquity"]

    def getGrossMargins(self):
        self.metrics["Gross Margins"] = self._findAvg(self.financialRatios, "grossProfitMargin")
  
    # Evaluate Fundamentals 
    def analyse(self) -> dict:
        try :
            if not (self.balanceSheets and self.incomeStatements):
                raise ValueError(f"insufficient fundamentals to value {self.symbol}")
            # Run all the tests
            tests = [self.currentRatioCheck,self.peRatioCheck,self.debtRatioCheck, self.noLossesCheck, self.earningsYieldCheck, self.stockRepurchaseCheck,
                     self.calculateROIC, self.calculateOROIC, self.calculateMarginOfSafety,
                     self.getBasicInformation,
                     self.calculateReproductionCost, self.getDividendYield, self.calculateAverageGrowth, self.getROE, self.getGrossMargins]
            
            for test in tests:
                try:
                    test()
                except Exception as e:
                    print("Error: " , e, flush=True)
                    return # Future feature : continue the loop instead of returning and accomodate for missing data in database schema and UI
           
            return {
                "keyMetrics" : self.keyMetrics,
                "overallMetrics" : self.metrics,
                "booleanMetrics" : self.booleanMetrics,
                "qualitativeMetrics" : self.qualitativeMetrics
            }       
        except Exception as e:
            print("Error: " , e, flush=True)
            return None     
    


def analyser(ticker : str, settings : Settings):
    try:
        client = FMClient()
        return StockAnalysis(ticker, client, settings).analyse()
    except Exception as e:
        print("Missing data for: " + ticker)
        print(e)


# #test
# settings = Settings()
# analyser("JNJ" , settings)
