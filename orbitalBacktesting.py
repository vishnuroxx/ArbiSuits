#IMPORTS
import os
import requests
from enum import Enum, auto
from dotenv import load_dotenv
from dataclasses import dataclass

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
            raise FmpUrlException(FMClient.ERROR_CODES[response.status_code] + ": " + query)



class StockData(Enum):
    IS_CONSERVATIVELY_FINANCED = auto()
    SUFFICIENT_CURRENT_RATIO = auto()
    REASONABLE_PRICE_EARNINGS_RATIO = auto()
    CONSISTENT_GROWTH = auto()
    NO_LOSSSES  = auto()
    MARKET_VALUE = auto()
    ESTIMATED_REPRODUCTION_VALUE = auto()
    ESTIMATED_EPV = auto()
    MARGIN_OF_SAFETY = auto()
    
    OWNER_EARNINGS = auto()
    MAINTENANCE_CAPEX = auto()
    AVERAGE_INTEREST_EXPENSE = auto()
    AVERAGE_DEBT = auto()
    AVERAGE_EBIT = auto()

    PREVAILING_DEBT = auto()
    PREVAILING_EQUITY = auto()
    PREVAILING_CASH = auto()
    PREVAILING_INVESTMENT_CAPITAL = auto()
    CURRENT_MARKET_CAP = auto()

    ADJUSTED_ASSETS = auto()
    TOTAL_LIABILITIES = auto()
    ESTIMATED_INTANGIBLES = auto()

    # Key metrics
    WACC = auto()
    EPV = auto()
    EV = auto()
    ROIC = auto()
    OROIC = auto()


# Conversion to class
class StockAnalysis:
    def __init__(self, symbol : str, client : FMClient):
        self.symbol = symbol
        self.metric = {}
        self.keyMetrics = {}
        self.client = client
        self.taxRate = 0.38 # generic tax rate
        self.costOfEquity = 0.10 # generic cost of equity 
    


    #Set up url 


    # Evaluate Fundamentals

    def analyseCompanyData(self):
        COMPANY_PROFILE = self.client.search("/profile?symbol=" + self.symbol)[0]
        self.metric[StockData.CURRENT_MARKET_CAP] = COMPANY_PROFILE["marketCap"]


    def analyseFinancialRatios(self):
        FINANCIAL_RATIOS = self.client.search("/ratios?symbol=" + self.symbol)[0]

        self.metric[StockData.SUFFICIENT_CURRENT_RATIO] = [FINANCIAL_RATIOS["currentRatio"] > 1.5, FINANCIAL_RATIOS["currentRatio"]]
        self.metric[StockData.REASONABLE_PRICE_EARNINGS_RATIO] = [FINANCIAL_RATIOS["priceToEarningsRatio"] <= 30, 
                                                FINANCIAL_RATIOS["priceToEarningsRatio"]]
        self.metric[StockData.IS_CONSERVATIVELY_FINANCED] = [FINANCIAL_RATIOS["debtToAssetsRatio"] < 0.25, 
                                                FINANCIAL_RATIOS["debtToAssetsRatio"]]
        

    def _findTotal(self, data : dict, varName : str):
        result = 0

        for i in range(len(data)): 
            result += data[i][varName]

        return result

    def _findAvg(self, data : dict, varName : str):
        return round(self._findTotal(data, varName)/len(data), 2)


    def anlayseBalanceSheet(self):

        def calculateInvestedCapital():
            netPPE = BALANCE_SHEET[0]["propertyPlantEquipmentNet"]
            inventory = BALANCE_SHEET[0]["inventory"]
            accountReceivables = BALANCE_SHEET[0]["accountsReceivables"]
            goodwill = BALANCE_SHEET[0]["goodwillAndIntangibleAssets"] 
            operationalAssets = netPPE + inventory + accountReceivables + goodwill

            payables = BALANCE_SHEET[0]["totalPayables"] 
            accruedExpenses = BALANCE_SHEET[0]["accruedExpenses"] 
            deferredRevenue = BALANCE_SHEET[0]["deferredRevenue"] 
            operationalLiabilities = payables + deferredRevenue + accruedExpenses

            return operationalAssets - operationalLiabilities
        
        def calculateAdjustedAssets():
            return(BALANCE_SHEET[0]["totalAssets"] \
                        - 0.2 * BALANCE_SHEET[0]["accountsReceivables"] \
                        - BALANCE_SHEET[0]["goodwill"] \
                        - (BALANCE_SHEET[0]["totalPayables"] 
                            + BALANCE_SHEET[0]["accruedExpenses"] 
                                    + BALANCE_SHEET[0]["deferredRevenue"]))
        

        BALANCE_SHEET = self.client.search("/balance-sheet-statement?symbol=" + self.symbol + "&limit=5")


        # Store data
        self.metric[StockData.AVERAGE_DEBT] = self._findAvg(BALANCE_SHEET, "totalDebt")
        self.metric[StockData.PREVAILING_DEBT] = self._findTotal(BALANCE_SHEET, "totalDebt")

        self.metric[StockData.ADJUSTED_ASSETS] = calculateAdjustedAssets()
        self.metric[StockData.PREVAILING_INVESTMENT_CAPITAL] = calculateInvestedCapital()

        self.metric[StockData.TOTAL_LIABILITIES] = BALANCE_SHEET[0]["totalLiabilities"] 
        self.metric[StockData.PREVAILING_EQUITY] = BALANCE_SHEET[0]["totalEquity"]
        self.metric[StockData.PREVAILING_CASH] = BALANCE_SHEET[0]["cashAndCashEquivalents"]
        
        


    def _deltaPercentage(self, a, b):
        return round(((b - a)/a) * 100, 2)

    def analyseOwnersEarnings(self):
        OWNERS_EARNINGS_STATEMENT =  self.client.search("owner-earnings?symbol=" + self.symbol + "&limit=5")

        # Store data
        self.metric[StockData.OWNER_EARNINGS] = self._findAvg(OWNERS_EARNINGS_STATEMENT, "ownersEarnings")
        self.metric[StockData.MAINTENANCE_CAPEX] = self._findAvg(OWNERS_EARNINGS_STATEMENT, "maintenanceCapex")
        



    def analyseIncomeStatement(self):
        INCOME_STATEMENT =  self.client.search("income-statement?symbol=" + self.symbol + "&limit=5")
            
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
            self.metric[StockData.NO_LOSSSES] = [True, None] # update no losses metric
            for i in range(len(INCOME_STATEMENT) - 1, 0, -1):
                if INCOME_STATEMENT[i]["netIncome"] < 0:
                    self.metric[StockData.NO_LOSSSES] = [False, INCOME_STATEMENT[i]["date"]]
                else:    
                    lastChange = self._deltaPercentage(INCOME_STATEMENT[i]["operatingIncome"], 
                                                    INCOME_STATEMENT[i-1]["operatingIncome"])
                    totalGrowth += lastChange

            return round(totalGrowth / len(INCOME_STATEMENT), 2)
        
        def calculateIntangiblesEstimate():
            return (self._findAvg(INCOME_STATEMENT, "researchAndDevelopmentExpenses") * 10
                    + self._findAvg(INCOME_STATEMENT, "sellingGeneralAndAdministrativeExpenses") * 5)

        #update metrics
        self.metric[StockData.CONSISTENT_GROWTH] = [analyseGrowthConsistency(), avgGrowth()]
        self.metric[StockData.ESTIMATED_INTANGIBLES] = calculateIntangiblesEstimate()
        self.metric[StockData.AVERAGE_INTEREST_EXPENSE] = self._findAvg(INCOME_STATEMENT, "interestExpense")
        self.metric[StockData.AVERAGE_EBIT] = self._findAvg(INCOME_STATEMENT, "ebit")


    def _calculateWACC(self) -> float:
        # calcualte interest rate
        interestRate : float = self.metric[StockData.AVERAGE_INTEREST_EXPENSE] / self.metric[StockData.AVERAGE_DEBT]
        equity : float = self.metric[StockData.PREVAILING_EQUITY]
        debt : float = self.metric[StockData.PREVAILING_DEBT]
        total : float = equity + debt 
    
        WACC : float = (equity/total) * self.costOfEquity + (debt/total) * interestRate * (1 - self.taxRate)
       

        return WACC



    def _calculateEPV(self) -> int:
        WACC : float = self._calculateWACC() 
        ownersEarnings : float = self.metric[StockData.OWNER_EARNINGS]
        EPV : int = ownersEarnings / WACC
        return EPV

    def _calculateEV(self) -> int: 
        cash : float = self.metric[StockData.PREVAILING_CASH]
        mktCap : float = self.metric[StockData.CURRENT_MARKET_CAP]
        debt : float = self.metric[StockData.PREVAILING_DEBT]

        EV : int = mktCap + debt - cash
        
        
        return EV


    def _calculateROIC(self) -> float:
        ebit : int = self.metric[StockData.AVERAGE_EBIT]
        investedCapital : int = self.metric[StockData.PREVAILING_INVESTMENT_CAPITAL]
    
        taxRate : float = 0.38 # Generic tax rate
        NOPAT : float  = ebit * (1 - taxRate)
        ROIC : float = round(NOPAT / investedCapital, 2)  
        
        return ROIC

    def _calculateOROIC(self) -> float: # Owners Return on invested capital 
        ownersEarnings : int = self.metric[StockData.OWNER_EARNINGS]
        investedCapital : int = self.metric[StockData.PREVAILING_INVESTMENT_CAPITAL]
        EconomicNOPAT : float  = ownersEarnings * (1 - self.taxRate)
        OROIC : float = round(EconomicNOPAT / investedCapital, 2) 
        
        return OROIC
    

    def _updateKeyMetrics(self):
        self.keyMetrics[StockData.WACC] = (lambda x: Metric("EPV", x))(self._calculateWACC())
        self.keyMetrics[StockData.EPV] = (lambda x: Metric("EPV", x))(self._calculateEPV())
        self.keyMetrics[StockData.EV] = (lambda x: Metric("EV", x))(self._calculateEV())
        self.keyMetrics[StockData.ROIC] = (lambda x: Metric("ROIC", x, "Operations are funded by operational liabilities") if x < 0 \
                                                        else Metric("ROIC", x))(self._calculateROIC())
        
        self.keyMetrics[StockData.OROIC] = (lambda x: Metric("OROIC", x, "Operations are funded by operational liabilities") if x < 0 \
                                                        else Metric("OROIC", x))(self._calculateROIC())
        
    def _calculateReproductionValue(self):
        return (self.metric[StockData.ESTIMATED_INTANGIBLES] 
                    + self.metric[StockData.ADJUSTED_ASSETS])

    def _calculateMarketValue(self):
        return (self.metric[StockData.CURRENT_MARKET_CAP] 
                    + self.metric[StockData.TOTAL_LIABILITIES])

    def _calculateMarginOfSafety(self):
        delta = -self._deltaPercentage(self.metric[StockData.ESTIMATED_REPRODUCTION_VALUE], 
                                        self.metric[StockData.MARKET_VALUE])
        return delta if delta > 0 else 0



    def analyse(self):
        self.analyseCompanyData()
        self.analyseFinancialRatios()
        self.analyseIncomeStatement()
        self.anlayseBalanceSheet()
        self.analyseOwnersEarnings()

        # Calculate Reproduction Value and market Value
        self.metric[StockData.ESTIMATED_REPRODUCTION_VALUE] = self._calculateReproductionValue() 
        self.metric[StockData.MARKET_VALUE] = self._calculateMarketValue()
    
        # update margin of safety 
        self.metric[StockData.MARGIN_OF_SAFETY] = self._calculateMarginOfSafety()

        #Calculate key metrics
        self._updateKeyMetrics()


        print(self.metric)
        print("#####")
        print(self.keyMetrics)


# test'
client = FMClient()
analyser = StockAnalysis("AAPL", client)
analyser.analyse()
    

