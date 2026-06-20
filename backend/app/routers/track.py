"""Daily tracking API (Phase 8)."""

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
from app.schemas.track import (
    DailyBundleResponse,
    MealEntryCreate,
    MealEntryCreateResponse,
    MealEntryPublic,
    WeightSaveBody,
    WorkoutSaveBody,
)
from app.services import profile_service, track_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/track", tags=["track"])


def _parse_log_date(raw: str | None) -> date:
    if not raw or not raw.strip():
        return date.today()
    try:
        return date.fromisoformat(raw.strip())
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date. Use YYYY-MM-DD.",
        ) from exc


@router.get("/{profile_id}/daily", response_model=DailyBundleResponse)
def get_daily(
    profile_id: uuid.UUID,
    date: str | None = Query(None, alias="date"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DailyBundleResponse:
    """Return the day's log, meal entries, targets, planned gym slice, workout + weight if any."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    log_date = _parse_log_date(date)
    return track_service.build_daily_bundle(db, profile=profile, log_date=log_date)


@router.post("/{profile_id}/meal-entry", response_model=MealEntryCreateResponse, status_code=status.HTTP_201_CREATED)
def create_meal_entry(
    profile_id: uuid.UUID,
    body: MealEntryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MealEntryCreateResponse:
    """Calculate macros via OpenAI, persist meal entry, update daily totals."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    enforce_ai_calls_per_profile_hour(profile_id, "meal_entry")

    try:
        entry, bundle = track_service.add_meal_entry_with_ai(db, profile=profile, body=body)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except Exception:
        logger.exception("Meal entry creation failed.")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Macro calculation failed.",
        ) from None

    return MealEntryCreateResponse(
        meal_entry=MealEntryPublic.model_validate(entry),
        daily=bundle,
    )


@router.post("/{profile_id}/workout", response_model=dict)
def save_workout(
    profile_id: uuid.UUID,
    body: WorkoutSaveBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Upsert workout log for a calendar day."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    row = track_service.upsert_workout_log(
        db,
        profile_id=profile_id,
        log_date=body.log_date,
        day_label=body.day_label,
        exercises=body.exercises,
        notes=body.notes,
    )
    return {
        "id": str(row.id),
        "log_date": str(row.log_date),
        "day_label": row.day_label,
        "exercises": row.exercises,
        "notes": row.notes,
    }


@router.post("/{profile_id}/weight", response_model=dict)
def save_weight(
    profile_id: uuid.UUID,
    body: WeightSaveBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    """Upsert weight for a calendar day."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    row = track_service.upsert_weight_log(
        db,
        profile_id=profile_id,
        log_date=body.log_date,
        weight_kg=body.weight_kg,
    )
    return {"id": str(row.id), "log_date": str(row.log_date), "weight_kg": row.weight_kg}
