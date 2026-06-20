"""Profile ORM model."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.daily_log import DailyLog
    from app.models.goal import Goal
    from app.models.gym_schedule import GymSchedule
    from app.models.meal_plan import MealPlan
    from app.models.user import User
    from app.models.weight_log import WeightLog
    from app.models.workout_log import WorkoutLog


class Profile(Base):
    """Fitness profile belonging to a user (PRD Section 4 — profiles)."""

    __tablename__ = "profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    avatar_color: Mapped[str | None] = mapped_column(String(7), nullable=True)

    age: Mapped[int] = mapped_column(Integer, nullable=False)
    height_cm: Mapped[float] = mapped_column(Float, nullable=False)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    bmi: Mapped[float] = mapped_column(Float, nullable=False)
    profession: Mapped[str] = mapped_column(String(255), nullable=False)
    country: Mapped[str] = mapped_column(String(100), nullable=False)
    region: Mapped[str | None] = mapped_column(String(100), nullable=True)

    drinks_alcohol: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    smokes: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_non_veg: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    does_gym: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # JSONB: { interested: bool, brand: str|null, usage: str|null }
    creatine_info: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)
    protein_info: Mapped[dict[str, Any] | None] = mapped_column(JSONB, nullable=True)

    food_likes: Mapped[list[str]] = mapped_column(
        ARRAY(Text()),
        nullable=False,
        server_default=text("ARRAY[]::text[]"),
    )
    food_dislikes: Mapped[list[str]] = mapped_column(
        ARRAY(Text()),
        nullable=False,
        server_default=text("ARRAY[]::text[]"),
    )
    allergies: Mapped[list[str]] = mapped_column(
        ARRAY(Text()),
        nullable=False,
        server_default=text("ARRAY[]::text[]"),
    )

    plan_status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        server_default=text("'pending'"),
    )
    plan_job_id: Mapped[str | None] = mapped_column(String(255), nullable=True)

    email_reminders_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("false"),
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped[User] = relationship(back_populates="profiles")
    goal: Mapped[Goal | None] = relationship(
        back_populates="profile",
        uselist=False,
        cascade="all, delete-orphan",
    )
    meal_plans: Mapped[list[MealPlan]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
    )
    gym_schedules: Mapped[list[GymSchedule]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
    )
    daily_logs: Mapped[list[DailyLog]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
    )
    workout_logs: Mapped[list[WorkoutLog]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
    )
    weight_logs: Mapped[list[WeightLog]] = relationship(
        back_populates="profile",
        cascade="all, delete-orphan",
    )
