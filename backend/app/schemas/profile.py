"""Profile-related Pydantic schemas."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

PROFESSION_ACTIVITY_VALUES = (
    "Sedentary desk job",
    "Light activity",
    "Moderate activity",
    "Very active",
    "Athlete",
)


class ProfileCreate(BaseModel):
    """Payload to create a profile (PRD onboarding step 1 / Section 4)."""

    name: str = Field(..., min_length=1, max_length=100)
    avatar_color: str | None = Field(None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")
    age: int = Field(..., ge=10, le=100)
    height_cm: float = Field(..., ge=50, le=300)
    weight_kg: float = Field(..., ge=20, le=500)
    profession: str = Field(..., max_length=255)
    country: str = Field(..., min_length=2, max_length=100)
    region: str | None = Field(None, max_length=100)
    drinks_alcohol: bool = False
    smokes: bool = False
    is_non_veg: bool = False
    does_gym: bool = False
    creatine_info: dict[str, Any] | None = None
    protein_info: dict[str, Any] | None = None
    food_likes: list[str] = Field(default_factory=list)
    food_dislikes: list[str] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)
    email_reminders_enabled: bool = False

    @field_validator("profession")
    @classmethod
    def profession_must_be_allowed(cls, v: str) -> str:
        if v not in PROFESSION_ACTIVITY_VALUES:
            allowed = ", ".join(PROFESSION_ACTIVITY_VALUES)
            raise ValueError(f"profession must be one of: {allowed}")
        return v


class ProfileUpdate(BaseModel):
    """Partial update for a profile."""

    name: str | None = Field(None, min_length=1, max_length=100)
    avatar_color: str | None = Field(None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")
    age: int | None = Field(None, ge=10, le=100)
    height_cm: float | None = Field(None, ge=50, le=300)
    weight_kg: float | None = Field(None, ge=20, le=500)
    profession: str | None = Field(None, max_length=255)
    country: str | None = Field(None, min_length=2, max_length=100)
    region: str | None = Field(None, max_length=100)
    drinks_alcohol: bool | None = None
    smokes: bool | None = None
    is_non_veg: bool | None = None
    does_gym: bool | None = None
    creatine_info: dict[str, Any] | None = None
    protein_info: dict[str, Any] | None = None
    food_likes: list[str] | None = None
    food_dislikes: list[str] | None = None
    allergies: list[str] | None = None
    email_reminders_enabled: bool | None = None

    @field_validator("profession")
    @classmethod
    def profession_optional_allowed(cls, v: str | None) -> str | None:
        if v is None:
            return v
        if v not in PROFESSION_ACTIVITY_VALUES:
            allowed = ", ".join(PROFESSION_ACTIVITY_VALUES)
            raise ValueError(f"profession must be one of: {allowed}")
        return v


class ProfileResponse(BaseModel):
    """Profile returned to clients."""

    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    name: str
    avatar_color: str | None
    age: int
    height_cm: float
    weight_kg: float
    bmi: float
    profession: str
    country: str
    region: str | None
    drinks_alcohol: bool
    smokes: bool
    is_non_veg: bool
    does_gym: bool
    creatine_info: dict[str, Any] | None = None
    protein_info: dict[str, Any] | None = None
    food_likes: list[str] = Field(default_factory=list)
    food_dislikes: list[str] = Field(default_factory=list)
    allergies: list[str] = Field(default_factory=list)
    plan_status: str
    plan_job_id: str | None = None
    email_reminders_enabled: bool = False
    goal_type: str | None = None
    created_at: datetime
    updated_at: datetime
