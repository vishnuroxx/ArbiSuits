# Backend

FastAPI + async SQLAlchemy (asyncpg) + PostgreSQL. Design rule: the heavy work is
**offline** — the orchestrator runs `screener → valuation` and writes rows; the API
only ever reads them, so pages stay fast and a slow provider never blocks a request.

## 1. Run locally

Prereqs: **Docker Desktop** running. Put secrets in `backend/.env` (copy the example):

```env
FMP_APIKEY=...          # financials (Financial Modeling Prep)
FRED_APIKEY=...         # AAA bond yield (FRED)
JWT_SECRET=...          # >= 32 chars
```

Run everything from the `backend/` folder:

| Scenario | Command |
| --- | --- |
| First run / after deps or Dockerfile change | `docker compose up --build` |
| Normal restart (code hot-reloads) | `docker compose up` |
| Stream logs | `docker compose logs -f backend` |
| Stop (keep data) | `docker compose down` |
| Reset the database | `docker compose down -v && docker compose up --build` |

API on `http://localhost:8000`, PostgreSQL on `localhost:5432` (db/user/pass all
`arbisuits`). Migrations run automatically on container start in dev.

**Populate the database** (one-off, a few minutes — values a few hundred stocks). Run
inside the container, which has the keys and the right DB URL:

```bash
docker compose exec -w / backend python -m backend.orchestrator
```

### Daily startup

```bash
docker compose up -d                     # backend + db; data persists in the postgres_data volume
curl.exe http://localhost:8000/health    # MUST return {"status":"ok"} instantly
cd ../frontend && npm run dev
```

Health-check **before** touching the UI. Instant `ok` → the app is up; a hang → it's
infrastructure, not your code, so don't debug the app. In PowerShell use `curl.exe`
(bare `curl` is an alias for `Invoke-WebRequest`).

**If `/health` hangs but `docker compose ps` shows both containers `Up`:** the app is
fine *inside* Docker — Docker Desktop's Windows port proxy is wedged (common after a host
reboot). Fix: `wsl --shutdown`, reopen Docker Desktop, then `docker compose up -d` again.

## 2. Tests

The full suite needs a running Postgres (it creates a throwaway `arbisuits_test` DB and
migrates it with the real Alembic migrations). With the stack up:

```bash
# from backend/ — full suite (46 tests)
docker compose exec -w / -e TEST_DATABASE_URL=postgresql+asyncpg://arbisuits:arbisuits@db:5432/arbisuits_test \
  backend python -m pytest backend/tests
```

Unit tests need no database:

```bash
docker compose exec -w / backend python -m pytest \
  backend/tests/test_auth_unit.py backend/tests/test_backtester_unit.py \
  backend/tests/test_config_unit.py backend/tests/test_news_unit.py
```

Every external API (FMP / yfinance / FRED) is stubbed, so the suite is deterministic and
offline. The full per-test catalogue is in [../TESTS.md](../TESTS.md).

## 3. CI

`.github/workflows/ci.yml` runs on every push and PR to `main`. The backend job spins up
a Postgres service, `pip install`s, **smoke-imports the worker modules** (orchestrator /
backtester / screener — catches import-time crashes), then runs the full pytest suite.
Nothing to trigger by hand; keep it green. To reproduce a CI failure locally, run the
suite in §2.

## 4. Dev workflow

1. Branch off `main` (PR flow — no direct pushes).
2. Make the change. **Schema change?** Edit `models/databaseModels.py`, then autogenerate
   and *review* the migration (never hand-wave the generated SQL):
   ```bash
   docker compose run --rm backend alembic -c database/alembic.ini revision --autogenerate -m "describe change"
   ```
3. Add/adjust tests — unit for pure logic, integration through the app — and keep
   `TESTS.md` in sync.
4. Run the suite (§2) or push and let CI gate.
5. Open a PR; merge only when CI is green.

## 5. Structure

- `main.py` — builds the FastAPI app, mounts routes, security headers, dev/prod switch.
- `api/routes.py` — all endpoints (see §6).
- `orchestrator.py` — offline `screener → valuation → DB` job (`python -m backend.orchestrator`).
- `utils.py` — `analyseAndStore` (valuation → rows) and `resultToResponse` (the single field mapper).
- `backtester/orbitalBacktesting.py` — the valuation engine + cached FMP/FRED fetch.
- `screener/experimental/screener.py` — the live fundamentals screener (`screener/` also holds the parked event screener).
- `news/news.py` — Yahoo Finance (yfinance) company news, normalised and cached in-process.
- `handlers/auth.py` — bcrypt + JWT-cookie auth, origin/CSRF check.
- `config.py` — pydantic-settings; reads `.env`, normalizes the DB URL, enforces prod secrets.
- `models/` — SQLAlchemy tables (`databaseModels.py`) and request models (`backtestingModels.py`, etc.).
- `database/` — async engine, `alembic.ini`, `migrations/`.

## 6. Endpoints

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `POST /analyseTicker` | cookie | Default settings → cached DB read; custom settings → live valuation (not stored). |
| `GET /getScreenerData` | — | Screener rows (`is_screener` only), ranked by margin of safety. |
| `POST /companyNews` | origin | Recent company news. |
| `GET /settings` / `PUT /settings` | cookie | Read / save the user's valuation sliders. |
| `POST /auth/register` · `/auth/login` · `/auth/logout`, `GET /auth/me` | origin / cookie | Accounts and session. |
| `GET /health` | — | DB reachability check. |

## 7. pgAdmin4

Inspect the running database (not the raw Docker volume).

1. `docker compose up`, open pgAdmin4, right-click `Servers` → `Register` → `Server`.
2. Name it `ArbiSuits Local`; under `Connection` use host `localhost`, port `5432`,
   maintenance DB / username / password all `arbisuits`.

Tables live at `Servers > ArbiSuits Local > Databases > arbisuits > Schemas > public >
Tables`. If pgAdmin reports `password authentication failed` despite the right password,
another local PostgreSQL is holding `localhost:5432` — stop it (on this machine it was
`postgresql-x64-18`), restart the stack, reconnect.
