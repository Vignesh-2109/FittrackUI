"""Read/update active meal plan and gym schedule rows."""

from __future__ import annotations

import logging
import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.gym_schedule import GymSchedule
from app.models.meal_plan import MealPlan
from app.schemas.plan import GymSchedulePatchBody, MealPlanPatchBody
from app.services import ai_service

logger = logging.getLogger(__name__)


def get_active_meal_plan(db: Session, *, profile_id: uuid.UUID) -> MealPlan | None:
    stmt = select(MealPlan).where(
        MealPlan.profile_id == profile_id,
        MealPlan.is_active.is_(True),
    )
    return db.scalars(stmt).first()


def get_active_gym_schedule(db: Session, *, profile_id: uuid.UUID) -> GymSchedule | None:
    stmt = select(GymSchedule).where(
        GymSchedule.profile_id == profile_id,
        GymSchedule.is_active.is_(True),
    )
    return db.scalars(stmt).first()


def patch_active_meal_plan(db: Session, *, profile_id: uuid.UUID, body: MealPlanPatchBody) -> MealPlan:
    row = get_active_meal_plan(db, profile_id=profile_id)
    if row is None:
        raise ValueError("No active meal plan for this profile.")

    ai_service.validate_meal_plan_json(body.plan_data)
    row.plan_data = dict(body.plan_data)
    targets = body.plan_data["daily_targets"]
    row.daily_calories = int(targets["calories"])
    row.daily_protein_g = int(targets["protein_g"])
    row.daily_carbs_g = int(targets["carbs_g"])
    row.daily_fats_g = int(targets["fats_g"])
    db.add(row)
    db.commit()
    db.refresh(row)
    logger.info("Meal plan updated.", extra={"profile_id": str(profile_id), "meal_plan_id": str(row.id)})
    return row


def patch_active_gym_schedule(db: Session, *, profile_id: uuid.UUID, body: GymSchedulePatchBody) -> GymSchedule:
    row = get_active_gym_schedule(db, profile_id=profile_id)
    if row is None:
        raise ValueError("No active gym schedule for this profile.")

    ai_service.validate_gym_schedule_json(body.schedule_data)
    row.schedule_data = dict(body.schedule_data)
    db.add(row)
    db.commit()
    db.refresh(row)
    logger.info("Gym schedule updated.", extra={"profile_id": str(profile_id), "gym_schedule_id": str(row.id)})
    return row
