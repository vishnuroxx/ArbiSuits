"""Shared test setup for the backend suite.

The app builds its database engine once, at import time, from
``settings.database_url`` (see backend/database/database.py), and the handlers
import ``SessionLocal`` directly rather than through a dependency. That means we
can't redirect the database with FastAPI's ``dependency_overrides`` — we have to
point the environment at a throwaway test database *before* the backend is
imported. Everything below hangs off getting that order right.
"""

import asyncio
import os
import subprocess
import sys
from pathlib import Path

# Repo root on the path so ``import backend.*`` works wherever pytest is run from.
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

# --- point the backend at the test database BEFORE importing it ---
TEST_DB_URL = os.environ.get(
    "TEST_DATABASE_URL",
    "postgresql+asyncpg://arbisuits:arbisuits@localhost:5432/arbisuits_test",
)
os.environ["DATABASE_URL"] = TEST_DB_URL
os.environ["JWT_SECRET"] = "test-secret-key-at-least-32-characters-long"
os.environ["ENVIRONMENT"] = "development"
os.environ["ALLOWED_ORIGINS"] = "http://localhost:5173"

import asyncpg
import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text
from sqlalchemy.engine import make_url

from backend.main import app
from backend.api.routes import limiter
from backend.database.database import SessionLocal, engine

# Rate limiting would make tests flaky and pointless — turn it off everywhere.
limiter.enabled = False

ORIGIN = "http://localhost:5173"
TABLES = "users, key_metrics, overall_metrics, boolean_metrics, qualitative_metrics"


async def _create_database() -> None:
    """Create the test database if it doesn't already exist."""
    url = make_url(TEST_DB_URL)
    conn = await asyncpg.connect(
        host=url.host, port=url.port, user=url.username,
        password=url.password, database="postgres",
    )
    try:
        exists = await conn.fetchval(
            "SELECT 1 FROM pg_database WHERE datname = $1", url.database
        )
        if not exists:
            await conn.execute(f'CREATE DATABASE "{url.database}"')
    finally:
        await conn.close()


async def _truncate() -> None:
    async with engine.begin() as conn:
        await conn.execute(text(f"TRUNCATE {TABLES} RESTART IDENTITY CASCADE"))


@pytest.fixture(scope="session")
def event_loop():
    """One event loop for the whole session so the engine's connection pool
    isn't shared across loops (which asyncpg forbids)."""
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session")
def _db(event_loop):
    """Create the test database and bring its schema up to head via the real
    migrations, so it matches production exactly."""
    event_loop.run_until_complete(_create_database())
    alembic_ini = ROOT / "backend" / "database" / "alembic.ini"
    subprocess.run(
        [sys.executable, "-m", "alembic", "-c", str(alembic_ini), "upgrade", "head"],
        check=True, cwd=ROOT, env=os.environ.copy(),
    )
    yield


@pytest_asyncio.fixture
async def _clean(_db):
    """Empty the tables before each test so they don't bleed into each other."""
    await _truncate()
    yield


@pytest_asyncio.fixture
async def db(_clean):
    """A session for seeding rows inside a test."""
    async with SessionLocal() as session:
        yield session


@pytest_asyncio.fixture
async def client(_clean):
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as c:
        yield c


@pytest_asyncio.fixture
async def auth_client(client):
    """A client already signed in, for endpoints behind get_current_user."""
    await client.post(
        "/auth/register",
        json={"email": "tester@example.com", "password": "correct-horse-battery-staple"},
        headers={"origin": ORIGIN},
    )
    yield client
