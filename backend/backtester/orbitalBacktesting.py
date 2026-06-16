#IMPORTS
import os
import requests
from enum import Enum, auto
from dotenv import load_dotenv
from dataclasses import dataclass
from ..models.backtestingModels import Settings

# custom exception
class FmpUrlException(Exception):
    
        
    def __init__(self, *args):
        super().__init__(*args)



# metric class
@dataclass
class Metric:
    def __init__(self, name : str, value, note : str = "NIL"):
        self.name = name
        self.value = value
        self.note = note 

    def __repr__(self):
        return "<Metric : "  + self.name + " | " + str(self.value) + " | " + self.note + ">"  


# Financial Modelling API
class FMClient():
    #API KEY SET-UP
    load_dotenv()
    FMP_APIKEY = os.getenv("FMP_APIKEY")
    FMP_BASE_URL = "https://financialmodelingprep.com/stable/"
    ERROR_CODES = { 403: "Invalid API key",
                    429: "Too many requests(Add delay)",
                    500: "Internal Server Error",
                    400 : "Bad Url"}
    
    LIMIT = 5
    
    def __init__(self):
        if not FMClient.FMP_APIKEY:
            raise RuntimeError("FMP_APIKEY is missing from .env")
        

    def search(self, query : str) -> list:
        response = requests.get(FMClient.FMP_BASE_URL 
                            + query
                            + "&apikey=" + FMClient.FMP_APIKEY )
        
        if(response.status_code == 200):
            return response.json()
        else:
            raise FmpUrlException(FMClient.ERROR_CODES.get(response.status_code, "") + ": " + query)




# Conversion to class
class StockAnalysis:
    def __init__(self, symbol : str, client : FMClient, settings : Settings):
        self.symbol = symbol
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

    


    #Set up url 


    # Evaluate Fundamentals

    def analyseCompanyData(self):
        COMPANY_PROFILE = self.client.search("/profile?symbol=" + self.symbol)[0]
        self.metrics["Current Market Cap"] = COMPANY_PROFILE["marketCap"]
        self.qualitativeMetrics["Company Name"] = COMPANY_PROFILE["companyName"]
        self.qualitativeMetrics["Description"] = COMPANY_PROFILE["description"]
        self.qualitativeMetrics["Sector"] = COMPANY_PROFILE["sector"]

    
   
    def analysKeyMetrics(self):
        FMP_KEY_METRICS = self.client.search("/key-metrics?symbol=" + self.symbol)[0]
        self.metrics["ROIC"] = FMP_KEY_METRICS["returnOnInvestedCapital"]
        


    def analyseFinancialRatios(self):
        FINANCIAL_RATIOS = self.client.search("/ratios?symbol=" + self.symbol)[0]

        self.booleanMetrics["Sufficient Current Ratio"] = [FINANCIAL_RATIOS["currentRatio"] > self.__currentRatioSensitivity, FINANCIAL_RATIOS["currentRatio"]]
        self.booleanMetrics["Reasonable Price to Earnings Ratio"] = [FINANCIAL_RATIOS["priceToEarningsRatio"] <= self.__priceToEarningsRatioSensitivity, 
                                                FINANCIAL_RATIOS["priceToEarningsRatio"]]
        self.booleanMetrics["Conservatively Financed"] = [FINANCIAL_RATIOS["debtToAssetsRatio"] < self.__debtToAssetsRatio, 
                                                FINANCIAL_RATIOS["debtToAssetsRatio"]]
        

    def _findTotal(self, data : dict, varName : str):
        result = 0

        for i in range(len(data)): 
            result += data[i][varName]

        return result

    def _findAvg(self, data : dict, varName : str):
        return round(self._findTotal(data, varName)/len(data), 2)


    def anlayseBalanceSheet(self):

        def calculateAdjustedAssets():
            return(BALANCE_SHEET[0]["totalAssets"] \
                        - 0.2 * BALANCE_SHEET[0]["accountsReceivables"] \
                        - BALANCE_SHEET[0]["goodwill"] \
                        - (BALANCE_SHEET[0]["totalPayables"] 
                            + BALANCE_SHEET[0]["accruedExpenses"] 
                                    + BALANCE_SHEET[0]["deferredRevenue"]))
        

        BALANCE_SHEET = self.client.search("/balance-sheet-statement?symbol=" + self.symbol + "&limit=" + str(self.client.LIMIT))


        # Store data
        self.metrics["Average Debt"] = self._findAvg(BALANCE_SHEET, "totalDebt")
        self.metrics["Adjusted Assets"] = calculateAdjustedAssets()

        self.metrics["Total Liabilities"] = BALANCE_SHEET[0]["totalLiabilities"] 
        self.metrics["Prevailing Equity"] = BALANCE_SHEET[0]["totalEquity"]
        self.metrics["Prevailing Debt"] = BALANCE_SHEET[0]["totalDebt"]
        self.metrics["Prevailing Cash"] = BALANCE_SHEET[0]["cashAndCashEquivalents"]

        self.metrics["Net PPE"] = BALANCE_SHEET[0]["propertyPlantEquipmentNet"]
        self.metrics["Net Working Capital"] = BALANCE_SHEET[0]["totalCurrentAssets"] \
                                                - BALANCE_SHEET[0]["totalCurrentLiabilities"]
        
        


    def _deltaPercentage(self, a, b):
        return round(((b - a)/a) * 100, 2)

    def analyseOwnersEarnings(self):
        OWNERS_EARNINGS_STATEMENT =  self.client.search("owner-earnings?symbol=" + self.symbol + "&limit=" + str(self.client.LIMIT))

        # Store data
        self.metrics["Owners Earnings"] = self._findAvg(OWNERS_EARNINGS_STATEMENT, "ownersEarnings")
        self.metrics["Maintenance Capex"] = abs(self._findAvg(OWNERS_EARNINGS_STATEMENT, "maintenanceCapex"))
        



    def analyseIncomeStatement(self):
        INCOME_STATEMENT =  self.client.search("income-statement?symbol=" + self.symbol + "&limit=" + str(self.client.LIMIT))
            
        def analyseGrowthConsistency():
            #Get Average Growth 
            for i in range(len(INCOME_STATEMENT) - 1, 0, -1):
                if(i > 0):
                    if(self._deltaPercentage(INCOME_STATEMENT[i]["operatingIncome"], 
                                            INCOME_STATEMENT[i-1]["operatingIncome"]) 
                                            < 3):
                        return False
                    
            return True
        
        def avgGrowth(): # Recheck this 
            totalGrowth = 0
            self.booleanMetrics["No Losses"] = [True, None] # update no losses metric
            for i in range(len(INCOME_STATEMENT) - 1, 0, -1):
                if INCOME_STATEMENT[i]["netIncome"] < 0:
                    self.booleanMetrics["No Losses"] = [False, INCOME_STATEMENT[i]["date"]]
                else:    
                    lastChange = self._deltaPercentage(INCOME_STATEMENT[i]["operatingIncome"], 
                                                    INCOME_STATEMENT[i-1]["operatingIncome"])
                    totalGrowth += lastChange

            return round(totalGrowth / len(INCOME_STATEMENT), 2)
        
        def calculateIntangiblesEstimate():
            return (self._findAvg(INCOME_STATEMENT, "researchAndDevelopmentExpenses") * self.__RNDmultiplier
                    + self._findAvg(INCOME_STATEMENT, "sellingGeneralAndAdministrativeExpenses") * self.__SGAmultiplier)

        #update metrics
        self.booleanMetrics["Consistent Growth"] = [analyseGrowthConsistency(), avgGrowth() / 100]
        self.metrics["Estimated Intangibles"] = calculateIntangiblesEstimate()
        self.metrics["Average Interest Expense"] = self._findAvg(INCOME_STATEMENT, "interestExpense")
        self.metrics["Average EBIT"] = self._findAvg(INCOME_STATEMENT, "ebit")


    def _calculateWACC(self) -> float:
        # calcualte interest rate
        interestRate : float = self.metrics["Average Interest Expense"] / self.metrics["Average Debt"]
        equity : float = self.metrics["Prevailing Equity"]
        debt : float = self.metrics["Prevailing Debt"]
        total : float = equity + debt 
    
        WACC : float = (equity/total) * self.costOfEquity + (debt/total) * interestRate * (1 - self.taxRate)
       

        return WACC



    def _calculateEPV(self) -> int:
        WACC : float = self._calculateWACC() 
        ownersEarnings : float = self.metrics["Owners Earnings"]
        EPV : int = ownersEarnings / WACC
        return EPV

    def _calculateEV(self) -> int: # to fix formula to account for operational cash
        cash : float = self.metrics["Prevailing Cash"] 
        mktCap : float = self.metrics["Current Market Cap"]
        debt : float = self.metrics["Prevailing Debt"]

        EV : int = mktCap + debt - cash
        
        
        return EV
    
    def _calculateInvestedCapital(self) -> int:
        self.metrics["Invested Capital"] = self.metrics["Prevailing Equity"] + self.metrics["Prevailing Debt"] \
                                            - self.metrics["Prevailing Cash"]
        return self.metrics["Invested Capital"]


    def _calculateROIC(self) -> float:
        return self.metrics["ROIC"]

    def _calculateOROIC(self) -> float: # Owners Return on invested capital 
        ownersEarnings : int = self.metrics["Owners Earnings"]
        investedCapital : int = self._calculateInvestedCapital()
        EconomicNOPAT : float  = ownersEarnings * (1 - self.taxRate)
        OROIC : float = round(EconomicNOPAT / investedCapital, 2) 
        
        return OROIC
    

    def _updateKeyMetrics(self):
        self.keyMetrics["EPV"] = (lambda x: Metric("EPV", x))(self._calculateEPV())
        self.keyMetrics["EV"] = (lambda x: Metric("EV", x))(self._calculateEV())
        self.keyMetrics["ROIC"] = (lambda x: Metric("ROIC", x, "Operations are funded by operational liabilities") if x < 0 \
                                                        else Metric("ROIC", x))(self._calculateROIC())
        
        self.keyMetrics["OROIC"] = (lambda x: Metric("OROIC", x, "Operations are funded by operational liabilities") if x < 0 \
                                                        else Metric("OROIC", x))(self._calculateOROIC())
        
        
       
        
    def _calculateReproductionValue(self):
        return (self.metrics["Estimated Intangibles"] 
                    + self.metrics["Adjusted Assets"])

    def _calculateMarketValue(self):
        return (self.metrics["Current Market Cap"] 
                    + self.metrics["Total Liabilities"])

    def _calculateMarginOfSafety(self):
        delta = self._deltaPercentage(self._calculateEV(), 
                                        self._calculateEPV())
        return delta 



    def analyse(self) -> dict:
        try :
            self.analyseCompanyData()
            self.analysKeyMetrics() 
            self.analyseFinancialRatios()
            self.analyseIncomeStatement()
            self.anlayseBalanceSheet()
            self.analyseOwnersEarnings()

            # Calculate Reproduction Value and market Value
            self.metrics["Estimated Reproduction Value"] = self._calculateReproductionValue() 
            self.metrics["Market Value"] = self._calculateMarketValue()

            #Calculate key metrics
            self._updateKeyMetrics()
        
            # update margin of safety 
            self.keyMetrics["Margin of Safety"] = Metric("Margin of Safety", self._calculateMarginOfSafety()/100)

    
            #Refactor metrics for router
            self.keyMetrics = {entry : val.__dict__ for entry,val in self.keyMetrics.items()}

           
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
    client = FMClient()
    return StockAnalysis(ticker, client, settings).analyse()
    


#test

setting = Settings()
analyser("Z", setting)