#IMPORTS
import os
import requests
from enum import Enum, auto
from dotenv import load_dotenv

#API KEY SET-UP
load_dotenv()
FMP_APIKEY = os.getenv("FMP_APIKEY")
FMP_BASE_URL = "https://financialmodelingprep.com/stable/"
ERROR_CODES = { 403: "Invalid API key",
                429: "Too many requests(Add delay)",
                500: "Internal Server Error",
                400 : "Bad Url"}

#Set up url 

def search(query : str) -> list:
    if not FMP_APIKEY:
        raise RuntimeError("FMP_APIKEY is missing from .env")

    response = requests.get(FMP_BASE_URL 
                        + query
                        + "&apikey=" + FMP_APIKEY )
    
    if(response.status_code == 200):
        return response.json()
    else:
        print(ERROR_CODES[response.status_code] + ": " + query)
    
        return None

# Use financial ratios -> create a check list
# Use checklist to create summary of stock 
# Select Stocks with minimal 75% record
# Calculate Margin of Safety 
# List Stock on React Website with card along with information


# Evaluate Fundamentals
 
currentRatio = 0
debtRatio = 0
priceEarningsRatio = 0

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
    

    


metric = {
    StockData.IS_CONSERVATIVELY_FINANCED : None,
    StockData.SUFFICIENT_CURRENT_RATIO : None,
    StockData.REASONABLE_PRICE_EARNINGS_RATIO : None,
    StockData.CONSISTENT_GROWTH : None,
    StockData.NO_LOSSSES : None,
    StockData.MARKET_VALUE : None,
    StockData.ESTIMATED_REPRODUCTION_VALUE : None,
    StockData.MARGIN_OF_SAFETY : None,

    StockData.ESTIMATED_EPV : None,
    StockData.OWNER_EARNINGS : None,
    StockData.MAINTENANCE_CAPEX : None,
    StockData.AVERAGE_INTEREST_EXPENSE : None,
    StockData.AVERAGE_DEBT : None,
    StockData.AVERAGE_EBIT : None,
    StockData.CURRENT_MARKET_CAP : None,
    StockData.PREVAILING_CASH : None,
    StockData.PREVAILING_INVESTMENT_CAPITAL : None,

    StockData.ADJUSTED_ASSETS : None,
    StockData.TOTAL_LIABILITIES : None,
    StockData.ESTIMATED_INTANGIBLES : None
    
    
}

def analyseCompanyData(symbol : str):
    COMPANY_PROFILE = search("/profile?symbol=" + symbol)[0]
    metric[StockData.CURRENT_MARKET_CAP] = COMPANY_PROFILE["marketCap"]


def analyseFinancialRatios(symbol : str):
    FINANCIAL_RATIOS = search("/ratios?symbol=" + symbol)[0]

    metric[StockData.SUFFICIENT_CURRENT_RATIO] = [FINANCIAL_RATIOS["currentRatio"] > 1.5, FINANCIAL_RATIOS["currentRatio"]]
    metric[StockData.REASONABLE_PRICE_EARNINGS_RATIO] = [FINANCIAL_RATIOS["priceToEarningsRatio"] <= 30, 
                                              FINANCIAL_RATIOS["priceToEarningsRatio"]]
    metric[StockData.IS_CONSERVATIVELY_FINANCED] = [FINANCIAL_RATIOS["debtToAssetsRatio"] < 0.25, 
                                            FINANCIAL_RATIOS["debtToAssetsRatio"]]
    


def anlayseBalanceSheet(symbol : str):
    BALANCE_SHEET = search("/balance-sheet-statement?symbol=" + symbol + "&limit=5")
    #Adjusting Values
    adjustedAssets = BALANCE_SHEET[0]["totalAssets"] \
                            - 0.2 * BALANCE_SHEET[0]["accountsReceivables"] \
                            - BALANCE_SHEET[0]["goodwill"] \
                            - (BALANCE_SHEET[0]["totalPayables"] 
                                + BALANCE_SHEET[0]["accruedExpenses"] 
                                        + BALANCE_SHEET[0]["deferredRevenue"])
    
    totalDebt = 0

    for i in range(len(BALANCE_SHEET) - 1, 0 - 1, -1):
        totalDebt += BALANCE_SHEET[i]["totalDebt"]
    
    # Calculate Invested Capital
    netPPE = BALANCE_SHEET[0]["propertyPlantEquipmentNet"]
    inventory = BALANCE_SHEET[0]["inventory"]
    accountReceivables = BALANCE_SHEET[0]["accountsReceivables"]
    goodwill = BALANCE_SHEET[0]["goodwillAndIntangibleAssets"] 
    operationalAssets = netPPE + inventory + accountReceivables + goodwill

    payables = BALANCE_SHEET[0]["totalPayables"] 
    accruedExpenses = BALANCE_SHEET[0]["accruedExpenses"] 
    deferredRevenue = BALANCE_SHEET[0]["deferredRevenue"] 
    operationalLiabilities = payables + deferredRevenue + accruedExpenses

    investedCapital = operationalAssets - operationalLiabilities




    # calculate averages
    metric[StockData.AVERAGE_DEBT] = round(totalDebt/len(BALANCE_SHEET), 1)



    metric[StockData.ADJUSTED_ASSETS] = adjustedAssets                          
    metric[StockData.TOTAL_LIABILITIES] = BALANCE_SHEET[0]["totalLiabilities"] 
    metric[StockData.PREVAILING_EQUITY] = BALANCE_SHEET[0]["totalEquity"]
    metric[StockData.PREVAILING_CASH] = BALANCE_SHEET[0]["cashAndCashEquivalents"]
    metric[StockData.PREVAILING_DEBT] = BALANCE_SHEET[0]["totalDebt"]
    metric[StockData.PREVAILING_INVESTMENT_CAPITAL] = investedCapital


def deltaPercentage(a, b):
    return round(((b - a)/a) * 100, 2)

def analyseOwnersEarnings(symbol : str):
    OWNERS_EARNINGS_STATEMENT =  search("owner-earnings?symbol=" + symbol + "&limit=5")
    totalOwnersEarnings = 0
    totalMaintenanceCapex = 0


    for i in range(len(OWNERS_EARNINGS_STATEMENT) - 1, 0 - 1, -1):
        totalOwnersEarnings += OWNERS_EARNINGS_STATEMENT[i]["ownersEarnings"]
        totalMaintenanceCapex += OWNERS_EARNINGS_STATEMENT[i]["maintenanceCapex"]


    # calculate averages
    metric[StockData.OWNER_EARNINGS] = round(totalOwnersEarnings/len(OWNERS_EARNINGS_STATEMENT), 1)
    metric[StockData.MAINTENANCE_CAPEX] = round(totalMaintenanceCapex/len(OWNERS_EARNINGS_STATEMENT), 1)
     



def analyseIncomeStatement(symbol : str):
    INCOME_STATEMENT =  search("income-statement?symbol=" + symbol + "&limit=5")
    growthConsistency = True # * may want to change
    totalGrowth = 0 # may want to change
    totalRND = 0
    totalSGA = 0
    totalGrossIncome = 0
    totalDeprecationAmortisation = 0
    totalInterestExpense = 0
    totalEBIT = 0


    #Get Average Growth 
    for i in range(len(INCOME_STATEMENT) - 1, 0 - 1, -1):
        if(i > 0):
            lastChange = deltaPercentage(INCOME_STATEMENT[i]["operatingIncome"], 
                                            INCOME_STATEMENT[i-1]["operatingIncome"])
            totalGrowth += lastChange
            if(lastChange < 3):
                growthConsistency = False
        
        if INCOME_STATEMENT[i]["netIncome"] < 0:
            metric[StockData.NO_LOSSSES] = [False, INCOME_STATEMENT[i]["date"]]

        totalRND += INCOME_STATEMENT[i]["researchAndDevelopmentExpenses"]
        totalSGA += INCOME_STATEMENT[i]["sellingGeneralAndAdministrativeExpenses"]
        totalGrossIncome += INCOME_STATEMENT[i]["grossProfit"]
        totalDeprecationAmortisation += INCOME_STATEMENT[i]["researchAndDevelopmentExpenses"]
        totalInterestExpense += INCOME_STATEMENT[i]["interestExpense"]
        totalEBIT += INCOME_STATEMENT[i]["ebit"]

    if( metric[StockData.NO_LOSSSES] == None):
        metric[StockData.NO_LOSSSES] = [True, None]

    #calculate averages
    averageRND = round(totalRND/len(INCOME_STATEMENT), 1)
    averageSGA = round(totalSGA/len(INCOME_STATEMENT), 1)
    averageGrowth = round(totalGrowth/len(INCOME_STATEMENT), 1)
    averageInterestExpense = round(totalInterestExpense/len(INCOME_STATEMENT), 1)
    averageEBIT = round(totalEBIT/len(INCOME_STATEMENT), 1)


    averageGrossIncome = round(totalGrossIncome/len(INCOME_STATEMENT), 1)
    averageDepreciationAmortisation = round(totalDeprecationAmortisation/len(INCOME_STATEMENT), 1)

    #update metrics
    metric[StockData.CONSISTENT_GROWTH] = [growthConsistency, averageGrowth]
    metric[StockData.ESTIMATED_INTANGIBLES] = (averageRND * 10 + averageSGA * 5)
    metric[StockData.AVERAGE_INTEREST_EXPENSE] = averageInterestExpense
    metric[StockData.AVERAGE_EBIT] = averageEBIT


consistenGrowth = True



keyMetrics = {
    StockData.WACC : None,
    StockData.EPV : None,
    StockData.EV : None,
    StockData.ROIC : None,
    StockData.OROIC : None
}

    

def calculateWACC(equityRate : float) -> float:
    # calcualte interest rate
    interestRate : float = metric[StockData.AVERAGE_INTEREST_EXPENSE] / metric[StockData.AVERAGE_DEBT]
    taxRate : float = 0.38 # generic tax rate
    equity : float = metric[StockData.PREVAILING_EQUITY]
    debt : float = metric[StockData.PREVAILING_DEBT]
    total : float = equity + debt 
  
    WACC : float = (equity/total) * equityRate + (debt/total) * interestRate * (1 - taxRate)
    keyMetrics[StockData.WACC] = WACC
    return WACC



def calculateEPV() -> int:
    WACC : float = calculateWACC(0.10) # generic 10% cost of equity
    ownersEarnings : float = metric[StockData.OWNER_EARNINGS]
    EPV : int = ownersEarnings / WACC
    keyMetrics[StockData.EPV] = EPV

    return EPV

def calculateEV() -> int: 
    cash : float = metric[StockData.PREVAILING_CASH]
    mktCap : float = metric[StockData.CURRENT_MARKET_CAP]
    debt : float = metric[StockData.PREVAILING_DEBT]

    EV : int = mktCap + debt - cash
    keyMetrics[StockData.EV] = EV
    
    return EV


def calculateROIC() -> float:
    ebit : int = metric[StockData.AVERAGE_EBIT]
    investedCapital : int = metric[StockData.PREVAILING_INVESTMENT_CAPITAL]
   
    taxRate : float = 0.38 # Generic tax rate
    NOPAT : float  = ebit * (1 - taxRate)
    ROIC : float = round(NOPAT / investedCapital, 2)  
    keyMetrics[StockData.ROIC] = ROIC
    return ROIC

def calculateOROIC() -> float: # Owners Return on invested capital 
    ownersEarnings : int = metric[StockData.OWNER_EARNINGS]
    investedCapital : int = metric[StockData.PREVAILING_INVESTMENT_CAPITAL]
    taxRate : float = 0.38 # Generic tax rate
    EconomicNOPAT : float  = ownersEarnings * (1 - taxRate)
    OROIC : float = round(EconomicNOPAT / investedCapital, 2) 
    keyMetrics[StockData.OROIC] = OROIC
    return OROIC

def analyse(symbol : str):
    analyseCompanyData(symbol)
    analyseFinancialRatios(symbol)
    analyseIncomeStatement(symbol)
    anlayseBalanceSheet(symbol)
    analyseOwnersEarnings(symbol)

    # Calculate Reproduction Value and market Value
    metric[StockData.ESTIMATED_REPRODUCTION_VALUE] =  metric[StockData.ESTIMATED_INTANGIBLES] \
                                                        + metric[StockData.ADJUSTED_ASSETS] 
    metric[StockData.MARKET_VALUE] = metric[StockData.CURRENT_MARKET_CAP] \
                                        + metric[StockData.TOTAL_LIABILITIES]
 
    # update margin of safety 
    delta = -deltaPercentage(metric[StockData.ESTIMATED_REPRODUCTION_VALUE], 
                                metric[StockData.MARKET_VALUE])
    metric[StockData.MARGIN_OF_SAFETY] = delta if delta > 0 else 0

    #Calculate key metrics
    calculateEPV()
    calculateEV()
    calculateROIC()
    calculateOROIC()

    print(metric)
    print("#####")
    print(keyMetrics)


# test
analyse("AAPL")

