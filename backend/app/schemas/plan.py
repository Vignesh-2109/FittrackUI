"""API schemas for meal plan + gym schedule (Phase 7)."""

from __future__ import annotations

import uuid
from typing import Any

from pydantic import BaseModel, Field


class MealPlanPublic(BaseModel):
    """Active meal plan payload for the client."""

    id: uuid.UUID
    profile_id: uuid.UUID
    version: int
    plan_data: dict[str, Any]
    daily_calories: int | None
    daily_protein_g: int | None
    daily_carbs_g: int | None
    daily_fats_g: int | None


class GymSchedulePublic(BaseModel):
    """Active gym schedule payload for the client."""

    id: uuid.UUID
    profile_id: uuid.UUID
    version: int
    schedule_data: dict[str, Any]


class MealPlanPatchBody(BaseModel):
    """Replace stored `plan_data` for the active meal plan."""

    plan_data: dict[str, Any] = Field(..., description="Full meal JSON (PRD §6.2)")


class GymSchedulePatchBody(BaseModel):
    """Replace stored `schedule_data` for the active gym schedule."""

    schedule_data: dict[str, Any] = Field(..., description="Full gym JSON (PRD §6.3)")
