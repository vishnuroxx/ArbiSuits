from datetime import UTC, datetime, timedelta
from uuid import UUID

import bcrypt
import jwt
from fastapi import HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from zxcvbn import zxcvbn

from ..config import settings
from ..database.database import SessionLocal
from ..models.authModels import LoginRequest, RegisterRequest
from ..models.databaseModels import User

COOKIE_NAME = "access_token"
ALGORITHM = "HS256"
_MAX_AGE = settings.jwt_expire_days * 24 * 3600
_MIN_PASSWORD_SCORE = 3  # zxcvbn 0-4; 3 = "safely unguessable"


def _check_password_strength(password: str, *user_inputs: str) -> None:
    result = zxcvbn(password, user_inputs=[u for u in user_inputs if u])
    if result["score"] < _MIN_PASSWORD_SCORE:
        feedback = result["feedback"]
        reason = feedback.get("warning") or "This password is too weak."
        suggestions = feedback.get("suggestions") or []
        if suggestions:
            reason = f"{reason} {suggestions[0]}".strip()
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, reason)


def _hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode()[:72], bcrypt.gensalt()).decode()


def _verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode()[:72], password_hash.encode())


_DUMMY_HASH = _hash_password("dummy")


def _serialize(user: User) -> dict:
    return {"id": str(user.id), "email": user.email, "username": user.username}


def _issue_cookie(response: Response, user_id: str) -> None:
    now = datetime.now(UTC)
    token = jwt.encode(
        {"sub": user_id, "iat": now.timestamp(), "exp": now + timedelta(seconds=_MAX_AGE)},
        settings.jwt_secret,
        algorithm=ALGORITHM,
    )
    prod = settings.environment == "production"
    response.set_cookie(
        COOKIE_NAME, token, max_age=_MAX_AGE,
        httponly=True, secure=prod, samesite="none" if prod else "lax", path="/",
    )


async def get_current_user(request: Request) -> User:
    try:
        payload = jwt.decode(request.cookies[COOKIE_NAME], settings.jwt_secret, algorithms=[ALGORITHM])
        user_id = UUID(payload["sub"])
    except (KeyError, jwt.PyJWTError, ValueError, TypeError):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    async with SessionLocal() as db:
        user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    # Reject tokens issued before the user's last logout (server-side revocation).
    if user.tokens_valid_from is not None and payload.get("iat", 0) < user.tokens_valid_from.timestamp():
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    return user


def verify_origin(request: Request) -> None:
    allowed = {o.strip() for o in settings.allowed_origins.split(",")}
    if request.headers.get("origin") not in allowed:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Invalid origin")


async def register(req: RegisterRequest, response: Response) -> dict:
    _check_password_strength(req.password, req.email, req.username or "")
    user = User(email=req.email, password_hash=_hash_password(req.password), username=req.username)
    async with SessionLocal() as db:
        db.add(user)
        try:
            await db.commit()
        except IntegrityError:
            await db.rollback()
            raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
        await db.refresh(user)
    _issue_cookie(response, str(user.id))
    return _serialize(user)


async def login(req: LoginRequest, response: Response) -> dict:
    async with SessionLocal() as db:
        user = await db.scalar(select(User).where(User.email == req.email))
    ok = _verify_password(req.password, user.password_hash if user else _DUMMY_HASH)
    if user is None or not ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    _issue_cookie(response, str(user.id))
    return _serialize(user)


async def logout(request: Request, response: Response) -> dict:
    token = request.cookies.get(COOKIE_NAME)
    if token:
        try:
            user_id = UUID(jwt.decode(token, settings.jwt_secret, algorithms=[ALGORITHM])["sub"])
        except (jwt.PyJWTError, KeyError, ValueError, TypeError):
            user_id = None
        if user_id is not None:
            async with SessionLocal() as db:
                user = await db.get(User, user_id)
                if user is not None:
                    user.tokens_valid_from = datetime.now(UTC)
                    await db.commit()
    prod = settings.environment == "production"
    response.delete_cookie(COOKIE_NAME, path="/", samesite="none" if prod else "lax", secure=prod)
    return {"ok": True}


def me(user: User) -> dict:
    return _serialize(user)
