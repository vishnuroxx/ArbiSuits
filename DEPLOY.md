# ArbiSuits: run, test, deploy

A short guide. Backend and Postgres run on Render, the frontend on Vercel.

## Run it locally

You need Docker Desktop running and Node 20+.

```bash
# 1. Secrets (fill in the API keys)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# 2. Backend + database (API on :8000)
docker compose -f backend/docker-compose.yml up --build -d

# 3. Fill the database once (screener -> valuation -> Postgres, a few minutes)
docker compose -f backend/docker-compose.yml exec -w / backend python -m backend.orchestrator

# 4. Frontend (on :5173)
cd frontend && npm install && npm run dev
```

Open http://localhost:5173/ArbiSuits and register an account.

## Test it locally

```bash
# Backend (needs the stack from step 2 running)
docker compose -f backend/docker-compose.yml exec -w / backend python -m pytest backend/tests

# Frontend
cd frontend && npm test
```

The same tests run automatically on GitHub for every push and pull request.

## Deploy

### Backend + database on Render

1. Push your code to GitHub.
2. Render Dashboard: New -> Blueprint -> pick this repo -> Apply. This reads
   `render.yaml` and creates the database, the API, and a nightly data refresh.
3. Open the API service and set these values (the rest are filled in for you):
   - `ALLOWED_ORIGINS` = your Vercel URL, e.g. `https://arbisuits.vercel.app`
   - `FMP_APIKEY`, `FRED_APIKEY`, `SEC_EMAIL`
4. Your API is now at `https://<your-api>.onrender.com`. Check `/health` returns ok.

### Frontend on Vercel

1. Vercel: New Project -> import this repo (keep the root at the repo root).
2. Add two environment variables:
   - `VITE_API_URL` = your Render API URL from above
   - `VITE_BASE_PATH` = `/`
3. Deploy. Then go back to Render and make sure `ALLOWED_ORIGINS` matches this
   Vercel URL exactly (no trailing slash), and redeploy the API.

Done. Register on your live site and refresh: you should stay logged in.

## How CI/CD works

- **CI (already on):** every push and pull request runs the full backend and
  frontend test suites on GitHub Actions (`.github/workflows/ci.yml`). Keep it green.
- **CD (once you deploy):** connect the repo to Render and Vercel and they both
  auto-deploy whenever you push to `main`. Nothing to add to the repo.

## Good to know

- The database starts empty. The nightly cron fills it, or run the orchestrator
  command from the "Run it locally" step 3 (in the Render Shell) to fill it now.
- If login fails in production with a 403, `ALLOWED_ORIGINS` does not match your
  Vercel URL. The API refuses to start if it is left as localhost in production.
