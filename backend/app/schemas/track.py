"""Schemas for daily tracking (Phase 8)."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class MealItemIn(BaseModel):
    food_item: str = Field(..., min_length=1, max_length=200)
    grams: float = Field(..., gt=0, le=10000)


class MealEntryCreate(BaseModel):
    log_date: date
    meal_title: str = Field(..., min_length=1, max_length=100)
    items: list[MealItemIn] = Field(..., min_length=1, max_length=40)


class MealEntryPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    meal_title: str
    items: list[dict[str, Any]]
    calories: float | None
    protein_g: float | None
    carbs_g: float | None
    fats_g: float | None
    created_at: datetime


class MacroTargetsPublic(BaseModel):
    calories: int
    protein_g: int
    carbs_g: int
    fats_g: int


class DailyBundleResponse(BaseModel):
    log_date: date
    daily_log_id: uuid.UUID | None
    total_calories: int
    total_protein_g: float
    total_carbs_g: float
    total_fats_g: float
    notes: str | None
    meal_entries: list[MealEntryPublic]
    targets: MacroTargetsPublic | None = None
    planned_workout: dict[str, Any] | None = None
    workout_log: dict[str, Any] | None = None
    weight_kg: float | None = None


class MealEntryCreateResponse(BaseModel):
    meal_entry: MealEntryPublic
    daily: DailyBundleResponse


class WorkoutSaveBody(BaseModel):
    log_date: date
    day_label: str | None = Field(None, max_length=50)
    exercises: list[dict[str, Any]] = Field(default_factory=list, max_length=80)
    notes: str | None = None


class WeightSaveBody(BaseModel):
    log_date: date
    weight_kg: float = Field(..., gt=20, le=400)
