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
from .utils import analyseAndStore
import asyncio


async def orchestrator() -> None:
    # tickers : list = runScreener() 
    tickersTemp = ['Z', 'ZG', 'INTU', 'ADBE', 'AD', 'ENSG', 'ADSK', 'CHWY', 'ACHR', 'PTC', 'NOG', 'WIX', 'SMR', 'BSY', 'TRU', 'GDDY', 'VERX', 'PCOR', 'XPEV', 'JOBY', 'EFX', 'NFLX', 'T', 'AR', 'HUBS', 'CSGP', 'SOUN', 'PBH', 'NU', 'EQT', 'RKT', 'CNX', 'SAP', 'PLTR', 'GRAB', 'BKV', 'RRC', 'BTG', 'IT', 'MSFT', 'WDAY', 'ERIE', 'OPCH', 'CMCSA', 'APPF', 'SPGI', 'PATH', 'PCTY']
    tickers : list = tickersTemp # Temporary Hard Code
    for ticker in tickers:
        analyseAndStore(ticker, True)
    
      
if __name__ == "__main__":
    asyncio.run(orchestrator())