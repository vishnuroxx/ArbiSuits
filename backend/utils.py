import asyncio
from .database.database import SessionLocal
from datetime import date, datetime
from .models.databaseModels import KeyMetric, OverallMetric, BooleanMetric, QualitativeMetric
from .backtester.orbitalBacktesting import analyser
from .screener.screener import runScreener
from .models.backtestingModels import Settings




async def analyseAndStore(ticker : str, screener_flag : bool = False):
    dateToday = date.today()
    settings = Settings() # Default Settings -> Future update: store and retrieve settings from database
    result = await asyncio.to_thread(analyser, ticker, settings)  # run the blocking FMP/FRED work off the event loop
    if result == None:
        print("Failed for " + ticker)
        return None

    # break down result into constituents
    keyMetricsData = result["keyMetrics"]
    overallMetricsData = result["overallMetrics"]
    booleanMetricsData = result["booleanMetrics"]
    qualitativeMetricsData = result["qualitativeMetrics"]
    
    #reformat
    key_metric = KeyMetric(
        ticker_id=ticker,
        valuation_date=dateToday,
        epv=keyMetricsData["EPV"],
        ev=keyMetricsData["EV"],
        roic=keyMetricsData["ROIC"],
        oroic=keyMetricsData["OROIC"],
        margin_of_safety=keyMetricsData["Margin of Safety"],
    )

    overall_metric = OverallMetric(
        ticker_id=ticker,
        valuation_date=dateToday,
        estimated_reproduction_value=overallMetricsData["Reproduction Value"],
        estimated_intangibles=overallMetricsData["Estimated Intangibles"],
        average_gross_margins=overallMetricsData["Gross Margins"],
        return_on_equity=overallMetricsData["Return on Equity"],
        average_eps_growth=overallMetricsData["Average EPS Growth"],
        average_dividend_yield=overallMetricsData["Average Dividend Yield"],
    )

    boolean_metric = BooleanMetric(
        ticker_id=ticker,
        valuation_date=dateToday,
        sufficient_current_ratio=booleanMetricsData["Sufficient Current Ratio"][0],
        sufficient_current_ratio_value=booleanMetricsData["Sufficient Current Ratio"][1],
        reasonable_price_to_earnings_ratio=booleanMetricsData["Reasonable Price to Earnings Ratio"][0],
        reasonable_price_to_earnings_ratio_value=booleanMetricsData["Reasonable Price to Earnings Ratio"][1],
        conservatively_financed=booleanMetricsData["Conservatively Financed"][0],
        conservatively_financed_value=booleanMetricsData["Conservatively Financed"][1],
        no_losses=booleanMetricsData["No Losses"][0],
        no_losses_value=datetime.strptime(booleanMetricsData["No Losses"][1], "%Y-%m-%d") if booleanMetricsData["No Losses"][1] else None,
        share_buy_backs=booleanMetricsData["Share Buybacks"][0],
        share_buy_backs_value=booleanMetricsData["Share Buybacks"][1],
        sufficient_earnings_yield=booleanMetricsData["Sufficient Earnings Yield"][0],
        sufficient_earnings_yield_value=booleanMetricsData["Sufficient Earnings Yield"][1]
    )

    qualitative_metric = QualitativeMetric(
        ticker_id=ticker,
        valuation_date=dateToday,
        company_name=qualitativeMetricsData["Company Name"],
        description=qualitativeMetricsData["Description"],
        sector=qualitativeMetricsData["Sector"],
        is_screener=screener_flag,
    )

    async with SessionLocal() as db:
        await db.merge(key_metric)
        await db.merge(overall_metric)
        await db.merge(boolean_metric)
        await db.merge(qualitative_metric)
        await db.commit()
    
    print("Successful for " + ticker)
     
