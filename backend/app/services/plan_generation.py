"""Persist AI-generated meal plan + gym schedule for a profile."""

from __future__ import annotations

import logging
import uuid

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, selectinload

from app.models.gym_schedule import GymSchedule
from app.models.meal_plan import MealPlan
from app.models.profile import Profile
from app.models.user import User
from app.services import ai_service

logger = logging.getLogger(__name__)


def _next_plan_version(db: Session, profile_id: uuid.UUID) -> int:
    v_meal = db.scalar(select(func.coalesce(func.max(MealPlan.version), 0)).where(MealPlan.profile_id == profile_id))
    v_gym = db.scalar(select(func.coalesce(func.max(GymSchedule.version), 0)).where(GymSchedule.profile_id == profile_id))
    return int(max(v_meal or 0, v_gym or 0)) + 1


def _deactivate_existing_plans(db: Session, profile_id: uuid.UUID) -> None:
    db.execute(
        update(MealPlan)
        .where(MealPlan.profile_id == profile_id, MealPlan.is_active.is_(True))
        .values(is_active=False)
    )
    db.execute(
        update(GymSchedule)
        .where(GymSchedule.profile_id == profile_id, GymSchedule.is_active.is_(True))
        .values(is_active=False)
    )


def run_generate_plan_for_profile(
    db: Session,
    *,
    profile_id: uuid.UUID,
    celery_task_id: str,
) -> None:
    """Load profile, call AI, write meal_plan + gym_schedule rows, set plan_status."""

    stmt = (
        select(Profile)
        .where(Profile.id == profile_id)
        .options(selectinload(Profile.goal))
    )
    profile = db.execute(stmt).scalar_one_or_none()
    if profile is None:
        logger.warning("generate plan: profile not found", extra={"profile_id": str(profile_id)})
        return

    if profile.plan_job_id != celery_task_id:
        logger.info(
            "Skipping stale plan job.",
            extra={"profile_id": str(profile_id), "expected": profile.plan_job_id, "task": celery_task_id},
        )
        return

    user = db.get(User, profile.user_id)

    try:
        meal_data = ai_service.generate_meal_plan_json(profile=profile, user=user)
        gym_data = ai_service.generate_gym_schedule_json(profile=profile, user=user)

        profile = db.get(Profile, profile_id)
        if profile is None or profile.plan_job_id != celery_task_id:
            logger.info(
                "Plan job cancelled before persist.",
                extra={"profile_id": str(profile_id), "task_id": celery_task_id},
            )
            return

        targets = meal_data["daily_targets"]
        daily_cal = int(targets["calories"])
        daily_p = int(targets["protein_g"])
        daily_c = int(targets["carbs_g"])
        daily_f = int(targets["fats_g"])

        version = _next_plan_version(db, profile_id)
        _deactivate_existing_plans(db, profile_id)

        meal_row = MealPlan(
            profile_id=profile_id,
            version=version,
            is_active=True,
            plan_data=meal_data,
            daily_calories=daily_cal,
            daily_protein_g=daily_p,
            daily_carbs_g=daily_c,
            daily_fats_g=daily_f,
        )
        gym_row = GymSchedule(
            profile_id=profile_id,
            version=version,
            is_active=True,
            schedule_data=gym_data,
        )
        db.add(meal_row)
        db.add(gym_row)

        profile.plan_status = "ready"
        db.add(profile)
        db.commit()
        logger.info(
            "Plan generation completed.",
            extra={"profile_id": str(profile_id), "version": version, "task_id": celery_task_id},
        )
    except Exception:
        db.rollback()
        profile = db.get(Profile, profile_id)
        if profile is not None and profile.plan_job_id == celery_task_id:
            profile.plan_status = "failed"
            db.add(profile)
            db.commit()
        logger.exception("Plan generation failed.", extra={"profile_id": str(profile_id)})
        raise


def cancel_plan_generation(db: Session, *, profile: Profile) -> tuple[str, str | None]:
    """Revoke the Celery task when possible and reset profile plan status to pending."""

    job_id = profile.plan_job_id
    if job_id:
        try:
            from app.workers.celery_app import celery_app

            celery_app.control.revoke(job_id, terminate=True)
            logger.info(
                "Revoked plan generation task.",
                extra={"profile_id": str(profile.id), "job_id": job_id},
            )
        except Exception:
            logger.warning(
                "Could not revoke Celery task; resetting profile status anyway.",
                extra={"profile_id": str(profile.id), "job_id": job_id},
                exc_info=True,
            )

    was_generating = profile.plan_status == "generating"
    profile.plan_status = "pending"
    profile.plan_job_id = None
    db.add(profile)
    db.commit()
    db.refresh(profile)

    if was_generating or job_id:
        detail = "Plan generation stopped."
    else:
        detail = "No active generation found; status reset to pending."

    return detail, job_id
