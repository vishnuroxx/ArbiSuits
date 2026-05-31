## 1. How to Run and Use

Create `.env` in the repository root:

```env
SEC_EMAIL=your-email@example.com
```

Run from the repository root:

```bash
pip install -r requirements.txt
python -m screener.screener
```

The screener takes no input and writes a ranked JSON array of ticker symbols to:

```text
screener/screener_output.json
```

## 2. How it works

The screener discovers a market universe, screens for real-time price distress, checks whether shortlisted stocks
have unfavorable SEC or news evidence, then returns ranked opportunity tickers.