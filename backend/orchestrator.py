'''
The orchestrator integrates the screener and backtester. screener.py returns the list of stocker tickers and backtester.py analyses these tickers. this information is stored in the database. 
'''

from .backtester.orbitalBacktesting import analyser
from .screener.screener import runScreener


def orchestrator() -> None:
    # tickers : list = runScreener() 
    tickersTemp = ['Z', 'ZG', 'INTU', 'ADBE', 'AD', 'ENSG', 'ADSK', 'CHWY', 'ACHR', 'PTC', 'NOG', 'WIX', 'SMR', 'BSY', 'TRU', 'GDDY', 'VERX', 'PCOR', 'XPEV', 'JOBY', 'EFX', 'NFLX', 'T', 'AR', 'HUBS', 'CSGP', 'SOUN', 'PBH', 'NU', 'EQT', 'RKT', 'CNX', 'SAP', 'PLTR', 'GRAB', 'BKV', 'RRC', 'BTG', 'IT', 'MSFT', 'WDAY', 'ERIE', 'OPCH', 'CMCSA', 'APPF', 'SPGI', 'PATH', 'PCTY']
    tickers : list = tickersTemp # Temporary Hard Code
    for ticker in tickers:
        pass
    


orchestrator()