"""Onboarding routes nested under /profiles."""

from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai_rate_limit import enforce_ai_calls_per_profile_hour
from app.database import get_db
from app.deps import get_current_user
from app.models.user import User
from app.schemas.goal import FoodPreferencesRequest, GoalSetRequest, GoalSetResponse
from app.schemas.profile import ProfileResponse
from app.services import onboarding_service, profile_service
from app.services.plan_generation import cancel_plan_generation
from app.workers.tasks import generate_fitness_plan

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/profiles", tags=["onboarding"])


class PlanStatusResponse(BaseModel):
    """Pollable plan generation status."""

    status: str = Field(..., description="pending | generating | ready | failed")
    job_id: str | None = None


class PlanGenerateResponse(BaseModel):
    """Response when queueing plan generation (Phase 6 extends this)."""

    job_id: str | None
    detail: str


class PlanCancelResponse(BaseModel):
    """Response when stopping plan generation."""

    status: str = Field(..., description="Profile plan_status after cancel (typically pending)")
    job_id: str | None = Field(None, description="Revoked Celery task id, if any")
    detail: str


@router.post("/{profile_id}/goal", response_model=GoalSetResponse)
def save_goal(
    profile_id: uuid.UUID,
    body: GoalSetRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GoalSetResponse:
    """Save goal and return mock feasibility assessment."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    try:
        return onboarding_service.upsert_goal_for_profile(db, profile=profile, body=body)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@router.post("/{profile_id}/food-preferences", response_model=ProfileResponse)
def save_food_preferences(
    profile_id: uuid.UUID,
    body: FoodPreferencesRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Persist food likes/dislikes, allergies, and supplement JSON."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    updated = onboarding_service.update_food_preferences(db, profile=profile, body=body)
    return profile_service.profile_to_response(updated)


@router.get("/{profile_id}/plan-status", response_model=PlanStatusResponse)
def plan_status(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlanStatusResponse:
    """Return stored plan generation status for the profile."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    return PlanStatusResponse(status=profile.plan_status, job_id=profile.plan_job_id)


@router.post("/{profile_id}/generate-plan", response_model=PlanGenerateResponse)
def generate_plan(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlanGenerateResponse:
    """Queue Celery task to generate meal plan + gym schedule (Phase 6)."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    if profile.plan_status == "generating" and profile.plan_job_id:
        return PlanGenerateResponse(
            job_id=profile.plan_job_id,
            detail="Plan generation already in progress.",
        )

    enforce_ai_calls_per_profile_hour(profile_id, "generate_plan")

    try:
        async_result = generate_fitness_plan.delay(str(profile_id))
    except Exception as exc:
        logger.exception("Failed to queue plan generation.", extra={"profile_id": str(profile_id)})
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not queue plan job. Is Redis running?",
        ) from exc

    job_id = str(async_result.id)
    profile.plan_job_id = job_id
    profile.plan_status = "generating"
    db.add(profile)
    db.commit()

    logger.info("Plan job queued.", extra={"profile_id": str(profile_id), "job_id": job_id})
    return PlanGenerateResponse(
        job_id=job_id,
        detail="Plan generation started. Poll plan-status until ready.",
    )


@router.post("/{profile_id}/cancel-plan", response_model=PlanCancelResponse)
def cancel_plan(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PlanCancelResponse:
    """Stop an in-progress plan job and reset profile status (idempotent)."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    detail, revoked_job_id = cancel_plan_generation(db, profile=profile)
    logger.info(
        "Plan generation cancelled.",
        extra={"profile_id": str(profile_id), "revoked_job_id": revoked_job_id},
    )
    return PlanCancelResponse(
        status=profile.plan_status,
        job_id=revoked_job_id,
        detail=detail,
    )
