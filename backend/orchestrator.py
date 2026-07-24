'''
The orchestrator integrates the screener and backtester. screener.py returns the list of stocker tickers and backtester.py analyses these tickers. this information is stored in the database. 
Usage: "python -m backend.orchestrator"
'''
from .backtester.orbitalBacktesting import analyser
from .screener.experimental.screener import screen_stocks
from .models.backtestingModels import Settings
from .utils import analyseAndStore
import asyncio


async def orchestrator() -> None:
    print("Running Orchestrator...Please wait...")
    tickers : list = await screen_stocks() 
    print("Screener Complete. Running Backtester...")
    for ticker in tickers[::5]: # for testing purposes 
        await analyseAndStore(ticker, True)  # wait for each ticker to be stores. Potential to make it concurrent.
      
if __name__ == "__main__":
    asyncio.run(orchestrator())