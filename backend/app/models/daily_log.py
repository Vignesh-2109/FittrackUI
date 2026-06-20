"""Daily log ORM model."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

if TYPE_CHECKING:
    from app.models.meal_entry import MealEntry
    from app.models.profile import Profile


class DailyLog(Base):
    """Per-day macro totals for a profile (PRD Section 4 — daily_logs)."""

    __tablename__ = "daily_logs"
    __table_args__ = (
        UniqueConstraint(
            "profile_id",
            "log_date",
            name="uq_daily_logs_profile_id_log_date",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    log_date: Mapped[date] = mapped_column(Date, nullable=False)
    total_calories: Mapped[int] = mapped_column(Integer, nullable=False, server_default=text("0"))
    total_protein_g: Mapped[float] = mapped_column(Float, nullable=False, server_default=text("0"))
    total_carbs_g: Mapped[float] = mapped_column(Float, nullable=False, server_default=text("0"))
    total_fats_g: Mapped[float] = mapped_column(Float, nullable=False, server_default=text("0"))
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    profile: Mapped[Profile] = relationship(back_populates="daily_logs")
    meal_entries: Mapped[list[MealEntry]] = relationship(
        back_populates="daily_log",
        cascade="all, delete-orphan",
    )
