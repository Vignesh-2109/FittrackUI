"""FastAPI application entry point."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.config import settings
from app.database import engine

logger = logging.getLogger(__name__)


class HealthResponse(BaseModel):
    """Response body for the health check endpoint."""

    status: str = Field(..., examples=["ok"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Verify database connectivity on startup."""

    logging.basicConfig(level=logging.INFO)
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("Database connection verified.")
    except Exception:
        logger.exception("Database connection check failed.")
        raise
    yield
    engine.dispose()


app = FastAPI(
    title="FitTrack AI API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Return API liveness status."""

    return HealthResponse(status="ok")
