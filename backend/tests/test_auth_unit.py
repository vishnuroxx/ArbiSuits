"""Unit tests for the pure auth helpers — no database, no app."""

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


# --- password hashing ---

def test_password_hash_round_trip():
    hashed = _hash_password("correct horse battery staple")
    assert hashed != "correct horse battery staple"  # never stored in clear
    assert _verify_password("correct horse battery staple", hashed) is True
    assert _verify_password("wrong password", hashed) is False


def test_hashes_are_salted_and_unique():
    # Same password, two calls — different hashes thanks to a random salt.
    assert _hash_password("hunter2") != _hash_password("hunter2")


def test_password_truncated_at_72_bytes():
    # bcrypt only looks at the first 72 bytes; both helpers truncate the same way,
    # so anything sharing the first 72 chars verifies against the same hash.
    base = "a" * 72
    hashed = _hash_password(base)
    assert _verify_password(base + "ignored-tail", hashed) is True


# --- serialization ---

def test_serialize_exposes_only_safe_fields():
    user = type("U", (), {"id": uuid.uuid4(), "email": "a@b.com", "username": "ann"})()
    out = _serialize(user)
    assert out == {"id": str(user.id), "email": "a@b.com", "username": "ann"}
    assert "password_hash" not in out


# --- JWT cookie ---

def _cookie_header(user_id: str) -> str:
    response = Response()
    _issue_cookie(response, user_id)
    return response.headers["set-cookie"]


def test_issue_cookie_encodes_a_decodable_token():
    user_id = str(uuid.uuid4())
    header = _cookie_header(user_id)
    token = header.split(f"{COOKIE_NAME}=", 1)[1].split(";", 1)[0]
    payload = jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])
    assert payload["sub"] == user_id
    assert "exp" in payload


def test_issue_cookie_sets_secure_dev_flags():
    header = _cookie_header(str(uuid.uuid4())).lower()
    assert "httponly" in header
    assert "samesite=lax" in header  # dev; production switches to none


# --- origin / CSRF check ---

class _Req:
    """Minimal stand-in for a request — verify_origin only reads headers."""

    def __init__(self, origin):
        self.headers = {"origin": origin} if origin is not None else {}


def test_verify_origin_allows_known_origin():
    verify_origin(_Req("http://localhost:5173"))  # does not raise


def test_verify_origin_rejects_foreign_origin():
    with pytest.raises(HTTPException) as exc:
        verify_origin(_Req("http://evil.example.com"))
    assert exc.value.status_code == 403


def test_verify_origin_rejects_missing_origin():
    with pytest.raises(HTTPException) as exc:
        verify_origin(_Req(None))
    assert exc.value.status_code == 403
