"""Active meal plan + gym schedule (Phase 7)."""

from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models.user import User
from app.schemas.plan import (
    GymSchedulePatchBody,
    GymSchedulePublic,
    MealPlanPatchBody,
    MealPlanPublic,
)
from app.services import plans_service, profile_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/plans", tags=["plans"])


def _ensure_profile(db: Session, *, profile_id: uuid.UUID, user_id: uuid.UUID):
    profile = profile_service.get_profile_for_user(db, profile_id=profile_id, user_id=user_id)
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return profile


@router.get("/{profile_id}/meal", response_model=MealPlanPublic)
def get_meal_plan(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MealPlanPublic:
    """Return the active meal plan JSON for a profile owned by the caller."""

    _ensure_profile(db, profile_id=profile_id, user_id=current_user.id)
    row = plans_service.get_active_meal_plan(db, profile_id=profile_id)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active meal plan. Generate a plan first.",
        )
    return MealPlanPublic(
        id=row.id,
        profile_id=row.profile_id,
        version=row.version,
        plan_data=row.plan_data,
        daily_calories=row.daily_calories,
        daily_protein_g=row.daily_protein_g,
        daily_carbs_g=row.daily_carbs_g,
        daily_fats_g=row.daily_fats_g,
    )


@router.get("/{profile_id}/gym", response_model=GymSchedulePublic)
def get_gym_schedule(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GymSchedulePublic:
    """Return the active gym schedule JSON for a profile owned by the caller."""

    _ensure_profile(db, profile_id=profile_id, user_id=current_user.id)
    row = plans_service.get_active_gym_schedule(db, profile_id=profile_id)
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active gym schedule. Generate a plan first.",
        )
    return GymSchedulePublic(
        id=row.id,
        profile_id=row.profile_id,
        version=row.version,
        schedule_data=row.schedule_data,
    )


@router.patch("/{profile_id}/meal", response_model=MealPlanPublic)
def patch_meal_plan(
    profile_id: uuid.UUID,
    body: MealPlanPatchBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MealPlanPublic:
    """Replace `plan_data` on the active meal plan (validated like AI output)."""

    _ensure_profile(db, profile_id=profile_id, user_id=current_user.id)
    try:
        row = plans_service.patch_active_meal_plan(db, profile_id=profile_id, body=body)
    except ValueError as exc:
        detail = str(exc)
        code = status.HTTP_404_NOT_FOUND if detail.startswith("No active") else status.HTTP_400_BAD_REQUEST
        raise HTTPException(status_code=code, detail=detail) from exc
    except Exception:
        logger.exception("Meal plan patch failed.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not update meal plan.",
        ) from None

    return MealPlanPublic(
        id=row.id,
        profile_id=row.profile_id,
        version=row.version,
        plan_data=row.plan_data,
        daily_calories=row.daily_calories,
        daily_protein_g=row.daily_protein_g,
        daily_carbs_g=row.daily_carbs_g,
        daily_fats_g=row.daily_fats_g,
    )


@router.patch("/{profile_id}/gym", response_model=GymSchedulePublic)
def patch_gym_schedule(
    profile_id: uuid.UUID,
    body: GymSchedulePatchBody,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GymSchedulePublic:
    """Replace `schedule_data` on the active gym schedule."""

    _ensure_profile(db, profile_id=profile_id, user_id=current_user.id)
    try:
        row = plans_service.patch_active_gym_schedule(db, profile_id=profile_id, body=body)
    except ValueError as exc:
        detail = str(exc)
        code = status.HTTP_404_NOT_FOUND if detail.startswith("No active") else status.HTTP_400_BAD_REQUEST
        raise HTTPException(status_code=code, detail=detail) from exc
    except Exception:
        logger.exception("Gym schedule patch failed.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not update gym schedule.",
        ) from None

    return GymSchedulePublic(
        id=row.id,
        profile_id=row.profile_id,
        version=row.version,
        schedule_data=row.schedule_data,
    )
