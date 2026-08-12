'''
The orchestrator integrates the screener and backtester. screener.py returns the list of stocker tickers and backtester.py analyses these tickers. this information is stored in the database. 
Usage: "python -m backend.orchestrator"
'''
from .backtester.orbitalBacktesting import ProviderError
from .screener.experimental.screener import screen_stocks
from .utils import analyseAndStore
import asyncio


async def orchestrator() -> None:
    print("Running Orchestrator...Please wait...")
    tickers : list = await screen_stocks()
    print("Screener Complete. Running Backtester...")
    for ticker in tickers: # for testing purposes
        try:
            await analyseAndStore(ticker, True)  # wait for each ticker to be stores. Potential to make it concurrent.
        except ProviderError as e:
            print(f"Provider refused ({e}); stopping run.")  # dead/limited key: the whole batch can't proceed
            break
      
if __name__ == "__main__":
    asyncio.run(orchestrator())