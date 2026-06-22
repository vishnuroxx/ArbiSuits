'''
The orchestrator integrates the screener and backtester. screener.py returns the list of stocker tickers and backtester.py analyses these tickers. this information is stored in the database. 
Usage: "python -m backend.orchestrator"
'''
from .database.database import SessionLocal
from datetime import date, datetime
from .models.databaseModels import KeyMetric, OverallMetric, BooleanMetric, QualitativeMetric
from .backtester.orbitalBacktesting import analyser
from .screener.screener import runScreener
from .models.backtestingModels import Settings
import asyncio


async def orchestrator() -> None:
    # tickers : list = runScreener() 
  
    tickersTemp = ['Z', 'ZG', 'INTU', 'ADBE', 'AD', 'ENSG', 'ADSK', 'CHWY', 'ACHR', 'PTC', 'NOG', 'WIX', 'SMR', 'BSY', 'TRU', 'GDDY', 'VERX', 'PCOR', 'XPEV', 'JOBY', 'EFX', 'NFLX', 'T', 'AR', 'HUBS', 'CSGP', 'SOUN', 'PBH', 'NU', 'EQT', 'RKT', 'CNX', 'SAP', 'PLTR', 'GRAB', 'BKV', 'RRC', 'BTG', 'IT', 'MSFT', 'WDAY', 'ERIE', 'OPCH', 'CMCSA', 'APPF', 'SPGI', 'PATH', 'PCTY']
    settings = Settings() # Default Settings -> Future update: store and retrieve settings from database
    tickers : list = tickersTemp # Temporary Hard Code
    dateToday = date.today()
    for ticker in tickers:
        result = analyser(ticker, settings) 
        if result == None:
            print("Failed for " + ticker)
            continue

        # break down result into constituents
        keyMetricsData = result["keyMetrics"]
        overallMetricsData = result["overallMetrics"]
        booleanMetricsData = result["booleanMetrics"]
        qualitativeMetricsData = result["qualitativeMetrics"]
        
        #reformat
        key_metric = KeyMetric(
            ticker_id = ticker,
            valuation_date = dateToday,
            epv = keyMetricsData["EPV"]["value"],
            ev =  keyMetricsData["EV"]["value"],
            roic =  keyMetricsData["ROIC"]["value"],
            oroic =  keyMetricsData["OROIC"]["value"],
            margin_of_safety =  keyMetricsData["Margin of Safety"]["value"],
            notes = {key : metric["note"] for key,metric in keyMetricsData.items()}
        )

        overall_metric = OverallMetric(
            ticker_id = ticker,
            valuation_date = dateToday,
            current_market_cap = overallMetricsData["Current Market Cap"],
            roic = overallMetricsData["ROIC"],
            invested_capital = overallMetricsData["Invested Capital"],
            estimated_intangibles = overallMetricsData["Estimated Intangibles"],
            average_interest_expense = overallMetricsData["Average Interest Expense"],
            average_ebit = overallMetricsData["Average EBIT"],
            average_debt = overallMetricsData["Average Debt"],
            prevailing_debt = overallMetricsData["Prevailing Debt"],
            adjusted_assets = overallMetricsData["Adjusted Assets"],
            total_liabilities = overallMetricsData["Total Liabilities"],
            prevailing_equity = overallMetricsData["Prevailing Equity"],
            prevailing_cash  = overallMetricsData["Prevailing Cash"],
            net_ppe = overallMetricsData["Net PPE"],
            net_working_capital = overallMetricsData["Net Working Capital"],
            owners_earnings = overallMetricsData["Owners Earnings"],
            maintenance_capex = overallMetricsData["Maintenance Capex"],
            estimated_reproduction_value = overallMetricsData["Estimated Reproduction Value"],
            market_value = overallMetricsData["Market Value"]
        )

        boolean_metric = BooleanMetric(
            ticker_id = ticker,
            valuation_date = dateToday,
            sufficient_current_ratio  = booleanMetricsData["Sufficient Current Ratio"][0],
            sufficient_current_ratio_value = booleanMetricsData["Sufficient Current Ratio"][1],
            reasonable_price_to_earnings_ratio = booleanMetricsData["Reasonable Price to Earnings Ratio"][0],
            reasonable_price_to_earnings_ratio_value = booleanMetricsData["Reasonable Price to Earnings Ratio"][1],
            conservatively_financed = booleanMetricsData["Conservatively Financed"][0],
            conservatively_financed_value = booleanMetricsData["Conservatively Financed"][1],
            no_losses = booleanMetricsData["No Losses"][0],
            no_losses_value = datetime.strptime(booleanMetricsData["No Losses"][1], "%Y-%m-%d") if booleanMetricsData["No Losses"][1] else None,
            consistent_growth = booleanMetricsData["Consistent Growth"][0],
            consistent_growth_value = booleanMetricsData["Consistent Growth"][1]                
        )

        qualitative_metric = QualitativeMetric(
            ticker_id = ticker,
            valuation_date = dateToday, 
            company_name = qualitativeMetricsData["Company Name"],
            description = qualitativeMetricsData["Description"],
            sector = qualitativeMetricsData["Sector"],
        )

        async with SessionLocal() as db:
            await db.merge(key_metric)
            await db.merge(overall_metric)
            await db.merge(boolean_metric)
            await db.merge(qualitative_metric)
            await db.commit()
        
        print("Successful for " + ticker)
      
if __name__ == "__main__":
    asyncio.run(orchestrator())