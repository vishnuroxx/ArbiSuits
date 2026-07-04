'''Version 2.0 Testing phase'''
import yfinance as yf
from yfinance import EquityQuery 
import asyncio



major_exchanges = [ # risk of rate limiting
    "DFM", "BUE", "VIE", "ASX", "BRU", "SAO", "TOR", "EBS", 
    "SGO", "SHH", "BVC", "PRA", "FRA", "CPH", "TAL", "CAI", 
    "MAD", "HEL", "PAR", "LSE", "ATH", "HKG", "BUD", "JKT", 
    "ISE", "TLV", "NSI", "ICE", "MIL", "JPX", "KSC", "KUW", 
    "CSE", "LIT", "RIS", "MEX", "KLS", "AMS", "OSL", "NZE", 
    "PHS", "KAR", "WSE", "LIS", "DOH", "BVB", "MCX", "SAU", 
    "STO", "SES", "SET", "IST", "TAI", "NYQ", "VSE", "JNB"
]

diluted_exchanges = ["NYQ"] # Only US STOCKs for now

async def screen_stocks() -> list:
    marketCapQuery = EquityQuery('gt', ["lastclosemarketcap.lasttwelvemonths", 1e9]) # 1 biLLION
    exchangeQuery = EquityQuery('is-in', ['exchange', *diluted_exchanges]) 
    roeQuery = EquityQuery('gt', ['returnonequity.lasttwelvemonths', 0.12])
    peRatioQuery = EquityQuery('lte',['peratio.lasttwelvemonths', 30])
    grossPorfitQuery = EquityQuery('gt', ["grossprofitmargin.lasttwelvemonths", 0.30])
    dividendsQuery = EquityQuery('gt', ["forward_dividend_yield", 0.02])
    query = EquityQuery('and',
                        [marketCapQuery,exchangeQuery, roeQuery, peRatioQuery, grossPorfitQuery,dividendsQuery])


    response = await asyncio.wait_for(
        asyncio.to_thread(yf.screen, query, size=250, sortField="grossprofitmargin.lasttwelvemonths"),
        timeout=30,
    )
    return [data['symbol'] for data in response['quotes']]
    

