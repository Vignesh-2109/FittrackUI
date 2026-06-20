"""Password hashing and JWT helpers."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

import bcrypt
from jose import JWTError, jwt

from app.config import settings

# bcrypt only uses the first 72 UTF-8 bytes of the password.
BCRYPT_MAX_PASSWORD_BYTES = 72


def _normalize_password_for_bcrypt(plain: str) -> str:
    """Truncate password to 72 UTF-8 bytes without splitting a code point."""

    data = plain.encode("utf-8")
    if len(data) <= BCRYPT_MAX_PASSWORD_BYTES:
        return plain
    truncated = data[:BCRYPT_MAX_PASSWORD_BYTES]
    while truncated:
        try:
            return truncated.decode("utf-8")
        except UnicodeDecodeError:
            truncated = truncated[:-1]
    return ""


def hash_password(plain: str) -> str:
    """Hash a password for storage (bcrypt)."""

    normalized = _normalize_password_for_bcrypt(plain)
    digest = bcrypt.hashpw(normalized.encode("utf-8"), bcrypt.gensalt())
    return digest.decode("ascii")


def verify_password(plain: str, hashed: str) -> bool:
    """Verify a password against a stored bcrypt hash."""

    normalized = _normalize_password_for_bcrypt(plain)
    try:
        return bcrypt.checkpw(
            normalized.encode("utf-8"),
            hashed.encode("ascii"),
        )
    except (ValueError, TypeError):
        return False


def create_access_token(*, subject_user_id: uuid.UUID) -> str:
    """Create a signed JWT with subject = user id."""

    expire = datetime.now(tz=UTC) + timedelta(minutes=settings.jwt_expire_minutes)
    payload: dict[str, Any] = {
        "sub": str(subject_user_id),
        "exp": expire,
    }
    return jwt.encode(
        payload,
        settings.jwt_secret,
        algorithm=settings.jwt_algorithm,
    )


def decode_access_token(token: str) -> uuid.UUID | None:
    """Decode JWT and return user id, or None if invalid."""

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
        )
        sub = payload.get("sub")
        if not isinstance(sub, str):
            return None
        return uuid.UUID(sub)
    except (JWTError, ValueError):
        return None
