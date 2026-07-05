"""Integration / system tests — real test database, app driven in-process."""

from datetime import date

import pytest

from backend.api import routes
from backend.database.database import SessionLocal
from backend.models.databaseModels import KeyMetric, QualitativeMetric

pytestmark = pytest.mark.asyncio

ORIGIN = {"origin": "http://localhost:5173"}


def _seed_screener_stock(db, ticker, name, mos, *, screener=True, d=date(2026, 1, 1)):
    db.add(KeyMetric(ticker_id=ticker, valuation_date=d, epv=1, ev=1, roic=0.1, oroic=0.1, margin_of_safety=mos))
    db.add(QualitativeMetric(ticker_id=ticker, valuation_date=d, company_name=name, description="...", sector="Tech", is_screener=screener))


# --- diagnostics ---

async def test_health_reports_db_reachable(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_security_headers_present(client):
    resp = await client.get("/health")
    assert resp.headers["x-content-type-options"] == "nosniff"
    assert resp.headers["referrer-policy"] == "no-referrer"


# --- auth ---

async def test_register_returns_user_and_signs_in(client):
    resp = await client.post(
        "/auth/register",
        json={"email": "alice@example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    assert resp.status_code == 200
    assert resp.json()["email"] == "alice@example.com"

    # the cookie set by register identifies the user
    me = await client.get("/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "alice@example.com"


async def test_register_rejects_duplicate_email(client):
    body = {"email": "bob@example.com", "password": "correct-horse-battery-staple"}
    first = await client.post("/auth/register", json=body, headers=ORIGIN)
    assert first.status_code == 200
    second = await client.post("/auth/register", json=body, headers=ORIGIN)
    assert second.status_code == 409


@pytest.mark.parametrize("payload", [
    {"email": "not-an-email", "password": "correct-horse-battery-staple"},  # malformed email
    {"email": "short@example.com", "password": "tiny"},    # password under 8 chars
])
async def test_register_rejects_invalid_input(client, payload):
    resp = await client.post("/auth/register", json=payload, headers=ORIGIN)
    assert resp.status_code == 422


async def test_register_rejects_weak_password(client):
    resp = await client.post(
        "/auth/register",
        json={"email": "weak@example.com", "password": "password"},
        headers=ORIGIN,
    )
    assert resp.status_code == 422
    assert isinstance(resp.json()["detail"], str)  # a human-readable reason, not a field-error list


async def test_email_is_normalized_to_lowercase(client):
    await client.post(
        "/auth/register",
        json={"email": "Carol@Example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    # login with a different casing still resolves to the same account
    resp = await client.post(
        "/auth/login",
        json={"email": "carol@example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    assert resp.status_code == 200


async def test_login_succeeds_with_correct_password(client):
    await client.post(
        "/auth/register",
        json={"email": "dan@example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    resp = await client.post(
        "/auth/login",
        json={"email": "dan@example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    assert resp.status_code == 200
    assert resp.json()["email"] == "dan@example.com"


async def test_login_rejects_wrong_password(client):
    await client.post(
        "/auth/register",
        json={"email": "eve@example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    resp = await client.post(
        "/auth/login",
        json={"email": "eve@example.com", "password": "wrong"},
        headers=ORIGIN,
    )
    assert resp.status_code == 401


async def test_login_rejects_unknown_email(client):
    resp = await client.post(
        "/auth/login",
        json={"email": "nobody@example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    assert resp.status_code == 401


async def test_logout_clears_session(client):
    await client.post(
        "/auth/register",
        json={"email": "frank@example.com", "password": "correct-horse-battery-staple"},
        headers=ORIGIN,
    )
    assert (await client.get("/auth/me")).status_code == 200

    await client.post("/auth/logout", headers=ORIGIN)
    assert (await client.get("/auth/me")).status_code == 401


async def test_me_requires_authentication(client):
    resp = await client.get("/auth/me")
    assert resp.status_code == 401


async def test_me_rejects_tampered_cookie(client):
    client.cookies.set("access_token", "not-a-real-jwt", domain="testserver")
    resp = await client.get("/auth/me")
    assert resp.status_code == 401


# --- screener ---

async def test_screener_is_empty_without_data(client):
    resp = await client.get("/getScreenerData")
    assert resp.status_code == 200
    assert resp.json() == []


async def test_screener_ranks_by_margin_and_excludes_non_screener(client, db):
    _seed_screener_stock(db, "AAPL", "Apple", 0.40)
    _seed_screener_stock(db, "NVDA", "Nvidia", 0.60)
    _seed_screener_stock(db, "HIDE", "Hidden Co", 0.99, screener=False)
    await db.commit()

    rows = (await client.get("/getScreenerData")).json()
    tickers = [r["ticker_id"] for r in rows]
    assert tickers == ["NVDA", "AAPL"]  # highest margin first, non-screener excluded


# --- analyse ---

async def test_analyse_returns_cached_metrics(auth_client, db):
    d = date(2026, 1, 1)
    db.add(KeyMetric(ticker_id="MSFT", valuation_date=d, epv=200, ev=150, roic=0.3, oroic=0.3, margin_of_safety=0.4))
    db.add(QualitativeMetric(ticker_id="MSFT", valuation_date=d, company_name="Microsoft", description="...", sector="Tech", is_screener=True))
    await db.commit()

    resp = await auth_client.post("/analyseTicker", json={"ticker": "MSFT", "settings": {}})
    assert resp.status_code == 200
    body = resp.json()
    assert float(body["keyMetrics"]["margin_of_safety"]) == 0.4
    assert body["qualitativeMetrics"]["company_name"] == "Microsoft"


async def test_analyse_runs_pipeline_on_cache_miss(auth_client, monkeypatch):
    # No data for this ticker → the endpoint should call analyseAndStore. We swap
    # in a stub that seeds a row instead of hitting the real FMP/network pipeline.
    async def fake_analyse_and_store(ticker):
        async with SessionLocal() as s:
            s.add(KeyMetric(ticker_id=ticker, valuation_date=date(2026, 1, 1), epv=1, ev=1, roic=0.1, oroic=0.1, margin_of_safety=0.15))
            await s.commit()

    monkeypatch.setattr(routes, "analyseAndStore", fake_analyse_and_store)

    resp = await auth_client.post("/analyseTicker", json={"ticker": "TSLA", "settings": {}})
    assert resp.status_code == 200
    assert float(resp.json()["keyMetrics"]["margin_of_safety"]) == 0.15


async def test_analyse_rejects_invalid_ticker(auth_client):
    resp = await auth_client.post("/analyseTicker", json={"ticker": "AAPL&limit=9999", "settings": {}})
    assert resp.status_code == 422


async def test_analyse_requires_authentication(client):
    resp = await client.post("/analyseTicker", json={"ticker": "MSFT", "settings": {}})
    assert resp.status_code == 401


# --- news ---

async def test_company_news_returns_articles(client, monkeypatch):
    monkeypatch.setattr(
        routes.News, "getNews",
        lambda ticker, days: [{"headline": "Big quarter", "source": "Wire"}],
    )
    resp = await client.post("/companyNews", json={"ticker": "AAPL", "days": 3}, headers=ORIGIN)
    assert resp.status_code == 200
    assert resp.json()[0]["headline"] == "Big quarter"


async def test_company_news_rejects_foreign_origin(client):
    resp = await client.post(
        "/companyNews",
        json={"ticker": "AAPL", "days": 3},
        headers={"origin": "http://evil.example"},
    )
    assert resp.status_code == 403
