"""Application settings loaded from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    """Runtime configuration for the API."""

    database_url: str
    redis_url: str
    environment: str
    frontend_url: str
    jwt_secret: str
    jwt_algorithm: str
    jwt_expire_minutes: int
    openai_api_key: str | None
    openai_model: str
    sambanova_api_key: str | None
    sambanova_model: str
    sambanova_base_url: str
    resend_api_key: str | None
    resend_from_email: str | None


def _require_env(name: str) -> str:
    value = os.environ.get(name)
    if not value or not value.strip():
        msg = f"Missing required environment variable: {name}"
        raise RuntimeError(msg)
    return value.strip()


def _int_env(name: str, default: int) -> int:
    raw = os.environ.get(name)
    if raw is None or not raw.strip():
        return default
    return int(raw.strip())


def load_settings() -> Settings:
    """Load and validate settings from the environment."""

    openai_raw = os.environ.get("OPENAI_API_KEY", "").strip()
    sambanova_raw = os.environ.get("SAMBANOVA_API_KEY", "").strip()
    sambanova_base = os.environ.get("SAMBANOVA_BASE_URL", "https://api.sambanova.ai/v1").strip()
    res_raw = os.environ.get("RESEND_API_KEY", "").strip()
    res_from = os.environ.get("RESEND_FROM_EMAIL", "").strip()
    return Settings(
        database_url=_require_env("DATABASE_URL"),
        redis_url=_require_env("REDIS_URL"),
        environment=os.environ.get("ENVIRONMENT", "development").strip(),
        frontend_url=os.environ.get("FRONTEND_URL", "http://localhost:3000").strip(),
        jwt_secret=_require_env("JWT_SECRET"),
        jwt_algorithm=os.environ.get("JWT_ALGORITHM", "HS256").strip(),
        jwt_expire_minutes=_int_env("JWT_EXPIRE_MINUTES", 10080),
        openai_api_key=openai_raw or None,
        openai_model=os.environ.get("OPENAI_MODEL", "gpt-4o-mini").strip(),
        sambanova_api_key=sambanova_raw or None,
        sambanova_model=os.environ.get("SAMBANOVA_MODEL", "DeepSeek-V3.1").strip(),
        sambanova_base_url=sambanova_base.rstrip("/"),
        resend_api_key=res_raw or None,
        resend_from_email=res_from or None,
    )


settings = load_settings()
