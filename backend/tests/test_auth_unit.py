"""Unit tests for the pure auth helpers (no database or running app needed)."""

import uuid

import jwt
import pytest
from fastapi import HTTPException, Response

from backend.config import settings
from backend.handlers.auth import (
    ALGORITHM,
    COOKIE_NAME,
    _hash_password,
    _issue_cookie,
    _serialize,
    _verify_password,
    verify_origin,
)


def test_password_hash_round_trip():
    """A password verifies against its own hash, and a wrong one does not."""
    hashed = _hash_password("correct horse battery staple")
    assert hashed != "correct horse battery staple"  # never stored in clear text
    assert _verify_password("correct horse battery staple", hashed) is True
    assert _verify_password("wrong password", hashed) is False


def test_hashes_are_salted_and_unique():
    """Hashing the same password twice gives different hashes (random salt)."""
    assert _hash_password("hunter2") != _hash_password("hunter2")


def test_password_truncated_at_72_bytes():
    """Passwords are compared on their first 72 bytes, matching bcrypt's limit."""
    base = "a" * 72
    hashed = _hash_password(base)
    assert _verify_password(base + "ignored-tail", hashed) is True


def test_serialize_exposes_only_safe_fields():
    """A serialized user exposes id/email/username and never the password hash."""
    user = type("U", (), {"id": uuid.uuid4(), "email": "a@b.com", "username": "ann"})()
    out = _serialize(user)
    assert out == {"id": str(user.id), "email": "a@b.com", "username": "ann"}
    assert "password_hash" not in out


def _cookie_header(user_id: str) -> str:
    """Issue an auth cookie for a user id and return the raw Set-Cookie header."""
    response = Response()
    _issue_cookie(response, user_id)
    return response.headers["set-cookie"]


def test_issue_cookie_encodes_a_decodable_token():
    """The auth cookie carries a JWT that decodes back to the user id."""
    user_id = str(uuid.uuid4())
    header = _cookie_header(user_id)
    token = header.split(f"{COOKIE_NAME}=", 1)[1].split(";", 1)[0]
    payload = jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])
    assert payload["sub"] == user_id
    assert "exp" in payload


def test_issue_cookie_sets_secure_dev_flags():
    """The auth cookie is HttpOnly and SameSite=Lax in development."""
    header = _cookie_header(str(uuid.uuid4())).lower()
    assert "httponly" in header
    assert "samesite=lax" in header  # production switches this to None


class _Req:
    """Minimal stand-in for a request; verify_origin only reads headers."""

    def __init__(self, origin):
        self.headers = {"origin": origin} if origin is not None else {}


def test_verify_origin_allows_known_origin():
    """A request from an allowed origin passes the CSRF origin check."""
    verify_origin(_Req("http://localhost:5173"))  # does not raise


def test_verify_origin_rejects_foreign_origin():
    """A request from an unknown origin is rejected with 403."""
    with pytest.raises(HTTPException) as exc:
        verify_origin(_Req("http://evil.example.com"))
    assert exc.value.status_code == 403


def test_verify_origin_rejects_missing_origin():
    """A request with no Origin header is rejected with 403."""
    with pytest.raises(HTTPException) as exc:
        verify_origin(_Req(None))
    assert exc.value.status_code == 403
