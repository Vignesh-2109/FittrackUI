"""User registration and credential authentication."""

from __future__ import annotations

import logging
import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.user import RegisterRequest
from app.security import hash_password, verify_password

logger = logging.getLogger(__name__)


def register_user(db: Session, body: RegisterRequest) -> User:
    """Create a new email/password user or raise on duplicate email."""

    email = body.email.lower().strip()
    user = User(
        email=email,
        name=body.name.strip() if body.name and body.name.strip() else None,
        password_hash=hash_password(body.password),
        google_id=None,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        logger.info("Registration failed: duplicate email.", extra={"email": email})
        db.rollback()
        raise ValueError("An account with this email already exists.") from None
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    """Return the user if email/password match, else None."""

    normalized = email.lower().strip()
    stmt = select(User).where(User.email == normalized)
    user = db.execute(stmt).scalar_one_or_none()
    if user is None or user.password_hash is None:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user


def get_user_by_id(db: Session, user_id: uuid.UUID) -> User | None:
    """Load user by primary key."""

    stmt = select(User).where(User.id == user_id)
    return db.execute(stmt).scalar_one_or_none()
