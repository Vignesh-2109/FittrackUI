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


def _require_env(name: str) -> str:
    value = os.environ.get(name)
    if not value or not value.strip():
        msg = f"Missing required environment variable: {name}"
        raise RuntimeError(msg)
    return value.strip()


def load_settings() -> Settings:
    """Load and validate settings from the environment."""

    return Settings(
        database_url=_require_env("DATABASE_URL"),
        redis_url=_require_env("REDIS_URL"),
        environment=os.environ.get("ENVIRONMENT", "development").strip(),
        frontend_url=os.environ.get("FRONTEND_URL", "http://localhost:3000").strip(),
    )


settings = load_settings()
