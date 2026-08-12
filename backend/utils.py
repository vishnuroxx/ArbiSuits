import asyncio
from .database.database import SessionLocal
from datetime import date, datetime
from .models.databaseModels import KeyMetric, OverallMetric, BooleanMetric, QualitativeMetric
from .backtester.orbitalBacktesting import analyser
from .models.backtestingModels import Settings




def resultToResponse(result : dict) -> dict:
    """Map analyser() output (display-name keys) to the column-name shape /analyseTicker returns."""
    key = result["keyMetrics"]
    overall = result["overallMetrics"]
    boolean = result["booleanMetrics"]
    qual = result["qualitativeMetrics"]
    return {
        "keyMetrics": {
            "epv": key["EPV"],
            "ev": key["EV"],
            "roic": key["ROIC"],
            "oroic": key["OROIC"],
            "margin_of_safety": key["Margin of Safety"],
        },
        "overallMetrics": {
            "estimated_reproduction_value": overall["Reproduction Value"],
            "estimated_intangibles": overall["Estimated Intangibles"],
            "average_gross_margins": overall["Gross Margins"],
            "return_on_equity": overall["Return on Equity"],
            "average_eps_growth": overall["Average EPS Growth"],
            "average_dividend_yield": overall["Average Dividend Yield"],
        },
        "booleanMetrics": {
            "sufficient_current_ratio": boolean["Sufficient Current Ratio"][0],
            "sufficient_current_ratio_value": boolean["Sufficient Current Ratio"][1],
            "reasonable_price_to_earnings_ratio": boolean["Reasonable Price to Earnings Ratio"][0],
            "reasonable_price_to_earnings_ratio_value": boolean["Reasonable Price to Earnings Ratio"][1],
            "conservatively_financed": boolean["Conservatively Financed"][0],
            "conservatively_financed_value": boolean["Conservatively Financed"][1],
            "no_losses": boolean["No Losses"][0],
            "no_losses_value": boolean["No Losses"][1],
            "share_buy_backs": boolean["Share Buybacks"][0],
            "share_buy_backs_value": boolean["Share Buybacks"][1],
            "sufficient_earnings_yield": boolean["Sufficient Earnings Yield"][0],
            "sufficient_earnings_yield_value": boolean["Sufficient Earnings Yield"][1],
        },
        "qualitativeMetrics": {
            "company_name": qual["Company Name"],
            "description": qual["Description"],
            "sector": qual["Sector"],
        },
    }

from pathlib import Path
async def analyseAndStore(ticker : str, screener_flag : bool = False):
    dateToday = date.today()
    settings = Settings()

    result = await asyncio.to_thread(analyser, ticker, settings)  # run the blocking FMP/FRED work off the event loop
    if result is None:
        PARENT_DIRECTORY = Path(__file__).parent.parent
        try:
            with open(PARENT_DIRECTORY / "frontend" / "src" / "public" / "failed_tickers.txt", 'a') as file:
                file.write(f"{ticker}\n")
        except OSError:
            pass
        print("Failed for " + ticker)
        return None

    resp = resultToResponse(result)
    boolean = dict(resp["booleanMetrics"])
    boolean["no_losses_value"] = (
        datetime.strptime(boolean["no_losses_value"], "%Y-%m-%d") if boolean["no_losses_value"] else None
    )

    async with SessionLocal() as db:
        await db.merge(KeyMetric(ticker_id=ticker, valuation_date=dateToday, **resp["keyMetrics"]))
        await db.merge(OverallMetric(ticker_id=ticker, valuation_date=dateToday, **resp["overallMetrics"]))
        await db.merge(BooleanMetric(ticker_id=ticker, valuation_date=dateToday, **boolean))
        await db.merge(QualitativeMetric(ticker_id=ticker, valuation_date=dateToday, is_screener=screener_flag, **resp["qualitativeMetrics"]))
        await db.commit()

    print("Successful for " + ticker)
     
