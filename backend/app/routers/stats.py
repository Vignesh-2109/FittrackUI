"""Statistics API (Phase 9)."""

from __future__ import annotations

import logging
import uuid
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.ai_rate_limit import enforce_ai_calls_per_profile_hour
from app.database import get_db
from app.deps import get_current_user
from app.models.user import User
from app.services import ai_service, profile_service, stats_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/stats", tags=["stats"])


def _parse_end_date(raw: str | None) -> date:
    if not raw or not raw.strip():
        return date.today()
    try:
        return date.fromisoformat(raw.strip())
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid end_date. Use YYYY-MM-DD.",
        ) from exc


@router.get("/{profile_id}/weekly")
def weekly_stats(
    profile_id: uuid.UUID,
    end_date: str | None = Query(None, alias="end_date"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    end = _parse_end_date(end_date)
    return stats_service.weekly_series(db, profile_id=profile_id, end=end)


@router.get("/{profile_id}/monthly")
def monthly_stats(
    profile_id: uuid.UUID,
    end_date: str | None = Query(None, alias="end_date"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    end = _parse_end_date(end_date)
    return stats_service.monthly_series(db, profile_id=profile_id, end=end)


@router.post("/{profile_id}/ai-analysis")
def ai_weekly_analysis(
    profile_id: uuid.UUID,
    end_date: str | None = Query(None, alias="end_date"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """OpenAI commentary on the last 7 days of logs."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    end = _parse_end_date(end_date)
    enforce_ai_calls_per_profile_hour(profile_id, "ai_analysis")
    try:
        summary = stats_service.build_analysis_context(db, profile_id=profile_id, end=end)
        result = ai_service.weekly_analysis_json(profile_name=profile.name, days_summary=summary)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception:
        logger.exception("AI weekly analysis failed.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI analysis failed.",
        ) from None
    return result
