"""Integration tests that drive the app in-process against the real test database."""

from datetime import date

import pytest
from sqlalchemy import select, text

from backend.api import routes
from backend.database.database import SessionLocal
from backend.models.databaseModels import KeyMetric, QualitativeMetric

pytestmark = pytest.mark.asyncio

ORIGIN = {"origin": "http://localhost:5173"}
PASSWORD = "correct-horse-battery-staple"


async def _register(client, email, password=PASSWORD):
    """Register a user with the given credentials and return the response."""
    return await client.post(
        "/auth/register", json={"email": email, "password": password}, headers=ORIGIN
    )


async def _login(client, email, password=PASSWORD):
    """Log in with the given credentials and return the response."""
    return await client.post(
        "/auth/login", json={"email": email, "password": password}, headers=ORIGIN
    )


def _seed_screener_stock(db, ticker, name, mos, *, screener=True, d=date(2026, 1, 1)):
    """Add the key + qualitative rows for one screener stock at a given margin of safety."""
    db.add(KeyMetric(ticker_id=ticker, valuation_date=d, epv=1, ev=1, roic=0.1, oroic=0.1, margin_of_safety=mos))
    db.add(QualitativeMetric(ticker_id=ticker, valuation_date=d, company_name=name, description="...", sector="Tech", is_screener=screener))


async def test_health_reports_db_reachable(client):
    """/health returns 200 and confirms the database is reachable."""
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


async def test_security_headers_present(client):
    """Responses carry the hardening headers (no-sniff, no-referrer)."""
    resp = await client.get("/health")
    assert resp.headers["x-content-type-options"] == "nosniff"
    assert resp.headers["referrer-policy"] == "no-referrer"


async def test_register_returns_user_and_signs_in(client):
    """Registering returns the new user and sets a cookie that /auth/me accepts."""
    resp = await _register(client, "alice@example.com")
    assert resp.status_code == 200
    assert resp.json()["email"] == "alice@example.com"

    me = await client.get("/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "alice@example.com"


async def test_register_rejects_duplicate_email(client):
    """Registering an email that already exists is rejected with 409."""
    assert (await _register(client, "bob@example.com")).status_code == 200
    assert (await _register(client, "bob@example.com")).status_code == 409


@pytest.mark.parametrize("payload", [
    {"email": "not-an-email", "password": PASSWORD},     # malformed email
    {"email": "short@example.com", "password": "tiny"},  # password under 8 chars
])
async def test_register_rejects_invalid_input(client, payload):
    """Malformed emails and too-short passwords are rejected with 422."""
    resp = await client.post("/auth/register", json=payload, headers=ORIGIN)
    assert resp.status_code == 422


async def test_register_rejects_weak_password(client):
    """A long-but-weak password is rejected with a human-readable reason."""
    resp = await _register(client, "weak@example.com", "password")
    assert resp.status_code == 422
    assert isinstance(resp.json()["detail"], str)


async def test_email_is_normalized_to_lowercase(client):
    """An email registered with mixed casing can log in using any casing."""
    await _register(client, "Carol@Example.com")
    resp = await _login(client, "carol@example.com")
    assert resp.status_code == 200


async def test_login_succeeds_with_correct_password(client):
    """Logging in with the correct password returns the account."""
    await _register(client, "dan@example.com")
    resp = await _login(client, "dan@example.com")
    assert resp.status_code == 200
    assert resp.json()["email"] == "dan@example.com"


async def test_login_rejects_wrong_password(client):
    """Logging in with the wrong password is rejected with 401."""
    await _register(client, "eve@example.com")
    resp = await _login(client, "eve@example.com", "wrong")
    assert resp.status_code == 401


async def test_login_rejects_unknown_email(client):
    """Logging in with an unregistered email is rejected with 401."""
    resp = await _login(client, "nobody@example.com")
    assert resp.status_code == 401


async def test_logout_clears_session(client):
    """After logout the session cookie no longer authenticates /auth/me."""
    await _register(client, "frank@example.com")
    assert (await client.get("/auth/me")).status_code == 200

    await client.post("/auth/logout", headers=ORIGIN)
    assert (await client.get("/auth/me")).status_code == 401


async def test_logout_revokes_the_existing_token(client):
    """A copy of the token captured before logout is rejected afterwards (server-side revocation)."""
    await _register(client, "revoke@example.com")
    stolen = client.cookies.get("access_token")
    assert (await client.get("/auth/me")).status_code == 200

    await client.post("/auth/logout", headers=ORIGIN)

    # replay the pre-logout token directly, as a thief with a copy would
    client.cookies.set("access_token", stolen, domain="testserver")
    assert (await client.get("/auth/me")).status_code == 401


async def test_login_after_logout_issues_a_working_session(client):
    """Logging back in after a logout mints a fresh token that authenticates."""
    await _register(client, "relog@example.com")
    await client.post("/auth/logout", headers=ORIGIN)
    assert (await _login(client, "relog@example.com")).status_code == 200
    assert (await client.get("/auth/me")).status_code == 200


async def test_me_requires_authentication(client):
    """/auth/me returns 401 when no one is logged in."""
    resp = await client.get("/auth/me")
    assert resp.status_code == 401


async def test_me_rejects_tampered_cookie(client):
    """A forged session cookie is rejected with 401."""
    client.cookies.set("access_token", "not-a-real-jwt", domain="testserver")
    resp = await client.get("/auth/me")
    assert resp.status_code == 401


async def test_screener_is_empty_without_data(client):
    """The screener returns an empty list when nothing has been stored."""
    resp = await client.get("/getScreenerData")
    assert resp.status_code == 200
    assert resp.json() == []


async def test_screener_ranks_by_margin_and_excludes_non_screener(client, db):
    """Screener rows are ranked by margin of safety and hide non-screener stocks."""
    _seed_screener_stock(db, "AAPL", "Apple", 0.40)
    _seed_screener_stock(db, "NVDA", "Nvidia", 0.60)
    _seed_screener_stock(db, "HIDE", "Hidden Co", 0.99, screener=False)
    await db.commit()

    rows = (await client.get("/getScreenerData")).json()
    tickers = [r["ticker_id"] for r in rows]
    assert tickers == ["NVDA", "AAPL"]  # highest margin first, non-screener excluded


async def test_analyse_returns_cached_metrics(auth_client, db):
    """Analysing a ticker that is already stored returns its cached metrics."""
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
    """A ticker with no stored data triggers the analyse pipeline as a screener row."""
    seen = {}

    async def fake_analyse_and_store(ticker, screener_flag=False):
        seen["flag"] = screener_flag
        async with SessionLocal() as s:
            s.add(KeyMetric(ticker_id=ticker, valuation_date=date(2026, 1, 1), epv=1, ev=1, roic=0.1, oroic=0.1, margin_of_safety=0.15))
            await s.commit()

    monkeypatch.setattr(routes, "analyseAndStore", fake_analyse_and_store)

    resp = await auth_client.post("/analyseTicker", json={"ticker": "TSLA", "settings": {}})
    assert resp.status_code == 200
    assert float(resp.json()["keyMetrics"]["margin_of_safety"]) == 0.15
    assert seen["flag"] is True


# What the real analyser() returns, keyed by display names (see resultToResponse).
_ANALYSER_RESULT = {
    "keyMetrics": {"EPV": 100.0, "EV": 80.0, "ROIC": 0.2, "OROIC": 0.18, "Margin of Safety": 0.2},
    "overallMetrics": {"Reproduction Value": 50.0, "Estimated Intangibles": 10.0, "Gross Margins": 0.4,
                       "Return on Equity": 0.15, "Average EPS Growth": 0.05, "Average Dividend Yield": 0.02},
    "booleanMetrics": {"Sufficient Current Ratio": [True, 2.0], "Reasonable Price to Earnings Ratio": [True, 20.0],
                       "Conservatively Financed": [True, 0.1], "No Losses": [True, None],
                       "Share Buybacks": [True, -5.0], "Sufficient Earnings Yield": [True, "AAA info"]},
    "qualitativeMetrics": {"Company Name": "Test Co", "Description": "...", "Sector": "Tech"},
}


async def test_analyse_custom_settings_is_ephemeral(auth_client, monkeypatch):
    """Non-default settings run a live valuation, return it mapped, and never touch the database."""
    monkeypatch.setattr(routes, "analyser", lambda ticker, settings: _ANALYSER_RESULT)

    resp = await auth_client.post(
        "/analyseTicker", json={"ticker": "AAPL", "settings": {"costOfEquity": 0.15}}
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["keyMetrics"]["margin_of_safety"] == 0.2
    assert body["booleanMetrics"]["no_losses"] is True
    assert body["qualitativeMetrics"]["company_name"] == "Test Co"

    # ephemeral: the shared tables (and thus the screener) saw nothing
    async with SessionLocal() as db:
        rows = (await db.execute(select(KeyMetric))).scalars().all()
    assert rows == []


async def test_analyse_rejects_out_of_range_settings(auth_client):
    """Settings outside the slider bounds are rejected with 422."""
    resp = await auth_client.post(
        "/analyseTicker", json={"ticker": "AAPL", "settings": {"costOfEquity": 0}}
    )
    assert resp.status_code == 422


async def test_analyse_rejects_invalid_ticker(auth_client):
    """A ticker containing junk characters is rejected with 422."""
    resp = await auth_client.post("/analyseTicker", json={"ticker": "AAPL&limit=9999", "settings": {}})
    assert resp.status_code == 422


async def test_analyse_requires_authentication(client):
    """/analyseTicker returns 401 when the caller is not logged in."""
    resp = await client.post("/analyseTicker", json={"ticker": "MSFT", "settings": {}})
    assert resp.status_code == 401


async def test_validate_ticker_confirms_known_symbol(auth_client, monkeypatch):
    """/validateTicker reports true for a symbol FMP recognises, false otherwise."""
    class FakeClient:
        def search(self, query):
            return [{"symbol": "AAPL"}]

    monkeypatch.setattr(routes, "FMClient", FakeClient)
    routes._ticker_cache.clear()

    assert (await auth_client.get("/validateTicker/AAPL")).json() == {"valid": True}
    assert (await auth_client.get("/validateTicker/ZZZZQ")).json() == {"valid": False}


async def test_validate_ticker_fails_open_on_provider_error(auth_client, monkeypatch):
    """A provider outage reports valid=true so it never blocks an analysis."""
    class BrokenClient:
        def search(self, query):
            raise RuntimeError("FMP down")

    monkeypatch.setattr(routes, "FMClient", BrokenClient)
    routes._ticker_cache.clear()

    assert (await auth_client.get("/validateTicker/AAPL")).json() == {"valid": True}


async def test_validate_ticker_rejects_junk_and_requires_auth(client):
    """Malformed tickers 422 via the path pattern; unauthenticated calls 401."""
    assert (await client.get("/validateTicker/AAPL")).status_code == 401
    await _register(client, "vt@example.com")
    assert (await client.get("/validateTicker/AAPL%26x%3D1")).status_code == 422


async def test_settings_require_authentication(client):
    """/settings returns 401 when no one is logged in."""
    resp = await client.get("/settings")
    assert resp.status_code == 401


async def test_settings_default_until_saved_then_roundtrip(auth_client):
    """/settings serves defaults before any save, then returns what was saved."""
    defaults = (await auth_client.get("/settings")).json()
    assert defaults["taxRate"] == 0.22

    custom = dict(defaults, taxRate=0.2, costOfEquity=0.15)
    put = await auth_client.put("/settings", json=custom, headers=ORIGIN)
    assert put.status_code == 200

    saved = (await auth_client.get("/settings")).json()
    assert saved["taxRate"] == 0.2
    assert saved["costOfEquity"] == 0.15


async def test_settings_reject_out_of_range(auth_client):
    """Saving settings outside the slider bounds is rejected with 422."""
    resp = await auth_client.put("/settings", json={"taxRate": 5}, headers=ORIGIN)
    assert resp.status_code == 422


async def test_settings_stored_at_bounded_scale(auth_client):
    """Saved floats are stored rounded to numeric scale, not the full binary64 expansion of 0.1."""
    defaults = (await auth_client.get("/settings")).json()
    await auth_client.put("/settings", json=dict(defaults, taxRate=0.1), headers=ORIGIN)

    async with SessionLocal() as db:
        raw = await db.scalar(text("SELECT tax_rate::text FROM user_settings"))
    assert raw == "0.1000"


async def test_cors_preflight_allows_put_settings(client):
    """The browser CORS preflight for saving settings must permit PUT, or the save never leaves the browser."""
    resp = await client.options(
        "/settings",
        headers={**ORIGIN, "access-control-request-method": "PUT"},
    )
    assert resp.status_code == 200
    assert "PUT" in resp.headers["access-control-allow-methods"]


async def test_company_news_returns_articles(client, monkeypatch):
    """/companyNews returns the articles supplied by the news provider."""
    monkeypatch.setattr(
        routes.News, "getNews",
        lambda ticker, days: [{"headline": "Big quarter", "source": "Wire"}],
    )
    resp = await client.post("/companyNews", json={"ticker": "AAPL", "days": 3}, headers=ORIGIN)
    assert resp.status_code == 200
    assert resp.json()[0]["headline"] == "Big quarter"


async def test_company_news_rejects_foreign_origin(client):
    """/companyNews rejects requests from an origin outside the allow-list."""
    resp = await client.post(
        "/companyNews",
        json={"ticker": "AAPL", "days": 3},
        headers={"origin": "http://evil.example"},
    )
    assert resp.status_code == 403
