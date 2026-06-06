# Backend

## 1. Run

From the repository root:

```bash
pip install -r requirements.txt
cd backend
fastapi dev main.py
```

Required `.env` values:

```env
FMP_APIKEY=your-fmp-key
SEC_EMAIL=your-email@example.com
```

## 2. Structure

- `main.py` creates the FastAPI app and includes API routes.
- `api/routes.py` defines backend endpoints.
- `orbitalBacktesting.py` runs ticker analysis.
- `screener/` runs the opportunity screener.
- `models/backtestingModels.py` contains backtesting request models.
- `models/screenerModels.py` contains screener models.

## 3. Endpoints

| Endpoint | Input | Output |
| --- | --- | --- |
| `POST /analyseTicker` | `{ "ticker": "AAPL", "settings": { ... } }` | Analysis metrics for the ticker |
| `GET /screenTickers` | None | `{ "tickers": ["AAPL", "..."] }` |
| `GET /test` | None | `{}` |
