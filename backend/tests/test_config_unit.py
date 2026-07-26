"""Unit tests for Settings validation in config.py (URL rewrite + prod secret guard)."""

import pytest
from pydantic import ValidationError

from backend.config import Settings


def _settings(**overrides):
    """Build a Settings with safe defaults, overriding only the fields under test."""
    base = {"jwt_secret": "x" * 32, "environment": "development"}
    base.update(overrides)
    return Settings(**base)


@pytest.mark.parametrize("raw", [
    "postgres://u:p@host:5432/db",
    "postgresql://u:p@host:5432/db",
])
def test_database_url_gets_asyncpg_driver(raw):
    """Render-style postgres URLs are rewritten to the asyncpg driver SQLAlchemy needs."""
    assert _settings(database_url=raw).database_url == "postgresql+asyncpg://u:p@host:5432/db"


def test_asyncpg_url_is_left_unchanged():
    """A URL already using the asyncpg driver passes through untouched."""
    url = "postgresql+asyncpg://u:p@host:5432/db"
    assert _settings(database_url=url).database_url == url


def test_production_rejects_short_jwt_secret():
    """Booting in production with a short JWT secret is refused."""
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        _settings(environment="production", jwt_secret="short")


def test_development_also_rejects_short_jwt_secret():
    """The weak-secret guard fires in development too, not only production."""
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        _settings(environment="development", jwt_secret="short")


def test_production_accepts_strong_jwt_secret():
    """Production boots when the JWT secret is long enough and origins are set."""
    s = _settings(environment="production", jwt_secret="y" * 32, allowed_origins="https://app.example.com")
    assert s.environment == "production"


def test_production_rejects_localhost_origins():
    """Booting in production with localhost origins is refused (would 403 every request)."""
    with pytest.raises(ValidationError, match="ALLOWED_ORIGINS"):
        _settings(environment="production", jwt_secret="y" * 32, allowed_origins="http://localhost:5173")
