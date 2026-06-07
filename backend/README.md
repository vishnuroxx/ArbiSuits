# Backend

## 1. Run

Install and start Docker Desktop first. Then create a repository root `.env` file:

```env
FMP_APIKEY=your-fmp-key
SEC_EMAIL=your-email@example.com
```

Run commands from the backend folder:

```bash
cd backend
```

| Scenario | Command | What it does |
| --- | --- | --- |
| First-time setup | `docker compose up --build` | Builds the backend image, starts PostgreSQL, applies migrations, then starts FastAPI. |
| Normal restart | `docker compose up` | Starts existing containers. Python code changes reload automatically. |
| After dependency or Dockerfile changes | `docker compose up --build` | Rebuilds the image so new packages or Docker changes are installed. |
| View backend logs | `docker compose logs -f backend` | Streams FastAPI logs. |
| Stop containers | `docker compose down` | Stops containers but keeps the PostgreSQL volume. |
| Reset database | `docker compose down -v` then `docker compose up --build` | Deletes the PostgreSQL volume and rebuilds the database from migrations. |

The backend runs at `http://localhost:8000`. PostgreSQL runs on `localhost:5432` with database/user/password `arbisuits`.

Migrations run automatically when the backend container starts. When the schema changes, update `models/databaseModels.py`, then create and review a migration:

```bash
docker compose run --rm backend alembic -c database/alembic.ini revision --autogenerate -m "describe change"
```

To run without Docker:

```bash
cd backend
pip install -r requirements.txt
fastapi dev main.py
```

Use this local database URL if you run the backend outside Docker:

```env
DATABASE_URL=postgresql+asyncpg://arbisuits:arbisuits@localhost:5432/arbisuits
```

## 2. pgAdmin4

Use pgAdmin4 to inspect the running PostgreSQL database, not the raw Docker volume.

1. Start the backend stack with `docker compose up`.
2. Open pgAdmin4.
3. Right-click `Servers` and choose `Register` > `Server`.
4. In `General`, set `Name` to `ArbiSuits Local`.
5. In `Connection`, use:

| Field | Value |
| --- | --- |
| Host name/address | `localhost` |
| Port | `5432` |
| Maintenance database | `arbisuits` |
| Username | `arbisuits` |
| Password | `arbisuits` |

Browse tables at `Servers > ArbiSuits Local > Databases > arbisuits > Schemas > public > Tables`.

If pgAdmin reports `password authentication failed` even with password `arbisuits`, another local PostgreSQL may already be using `localhost:5432`. Stop that local PostgreSQL service, restart this Docker stack, then reconnect in pgAdmin. On this machine, the conflicting service was `postgresql-x64-18`.

To run SQL, open `Query Tool` and use:

```sql
select * from users;
```

## 3. Structure

- `docker-compose.yml` starts PostgreSQL, its persistent volume, and the backend container.
- `Dockerfile` builds the backend image.
- `requirements.txt` lists backend Python dependencies.
- `main.py` creates the FastAPI app and includes API routes.
- `api/routes.py` defines backend endpoints.
- `database/database.py` exposes the async SQLAlchemy engine and DB session dependency.
- `database/alembic.ini` configures Alembic.
- `database/migrations/` contains database migrations.
- `models/databaseModels.py` contains SQLAlchemy database models.
- `orbitalBacktesting.py` runs ticker analysis.
- `screener/` runs the opportunity screener.
- `models/backtestingModels.py` contains backtesting request models.
- `models/screenerModels.py` contains screener models.

## 4. Endpoints

| Endpoint | Input | Output |
| --- | --- | --- |
| `POST /analyseTicker` | `{ "ticker": "AAPL", "settings": { ... } }` | Analysis metrics for the ticker |
| `GET /screenTickers` | None | `{ "tickers": ["AAPL", "..."] }` |
| `GET /test` | None | `{}` |
