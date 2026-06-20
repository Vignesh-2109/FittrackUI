"""Goal and onboarding-related Pydantic schemas."""

from __future__ import annotations

import uuid
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

GOAL_TYPES = ("weight_loss", "weight_gain", "muscle_gain", "strength_training")


class GoalFeasibilityPublic(BaseModel):
    """PRD Section 6.1 — feasibility payload returned to the client."""

    feasibility: Literal["achievable", "aggressive", "not_recommended"]
    reason: str
    ideal_kg_per_month: float
    ideal_total_kg: float
    ideal_months: int
    tips: list[str]


class GoalSetRequest(BaseModel):
    """Set or replace the goal for a profile."""

    type: Literal["weight_loss", "weight_gain", "muscle_gain", "strength_training"]
    current_weight_kg: float = Field(..., ge=20, le=500)
    target_weight_kg: float | None = Field(None, ge=20, le=500)
    target_months: int | None = Field(None, ge=1, le=12)

    @model_validator(mode="after")
    def require_targets_for_weight_goals(self) -> GoalSetRequest:
        if self.type in ("weight_loss", "weight_gain"):
            if self.target_weight_kg is None or self.target_months is None:
                raise ValueError("target_weight_kg and target_months are required for this goal type.")
        return self


class GoalSetResponse(BaseModel):
    """Persisted goal plus feasibility assessment."""

    id: uuid.UUID
    profile_id: uuid.UUID
    type: str
    current_weight_kg: float
    target_weight_kg: float | None
    target_months: int | None
    feasibility: GoalFeasibilityPublic


class FoodPreferencesRequest(BaseModel):
    """PRD onboarding step 3 — food and supplement preferences."""

    food_likes: list[str] = Field(default_factory=list)
    food_dislikes: list[str] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)
    creatine_info: dict | None = None
    protein_info: dict | None = None

    @field_validator("food_likes", "food_dislikes", "allergies")
    @classmethod
    def trim_tags(cls, v: list[str]) -> list[str]:
        if len(v) > 200:
            raise ValueError("Maximum 200 tags per list.")
        out: list[str] = []
        for item in v:
            s = item.strip()
            if s and len(s) <= 120:
                out.append(s)
        return out
