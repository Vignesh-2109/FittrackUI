"""Profile business logic."""

from __future__ import annotations

import logging
import random
import uuid
from typing import Any

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session, selectinload

from app.models.profile import Profile
from app.models.user import User
from app.schemas.profile import ProfileCreate, ProfileResponse, ProfileUpdate

logger = logging.getLogger(__name__)

MAX_PROFILES_PER_USER = 10

AVATAR_COLORS = (
    "#00FF87",
    "#FFB347",
    "#4D9FFF",
    "#E056FD",
    "#FF6B6B",
    "#95E1D3",
    "#F38181",
    "#AA96DA",
)


def compute_bmi(*, weight_kg: float, height_cm: float) -> float:
    """BMI = weight_kg / (height_m ** 2)."""

    height_m = height_cm / 100.0
    if height_m <= 0:
        raise ValueError("Invalid height for BMI.")
    return round(weight_kg / (height_m**2), 2)


def profile_to_response(profile: Profile) -> ProfileResponse:
    """Map ORM profile to API schema including optional goal type."""

    goal_type = profile.goal.type if profile.goal is not None else None
    return ProfileResponse(
        id=profile.id,
        user_id=profile.user_id,
        name=profile.name,
        avatar_color=profile.avatar_color,
        age=profile.age,
        height_cm=profile.height_cm,
        weight_kg=profile.weight_kg,
        bmi=profile.bmi,
        profession=profile.profession,
        country=profile.country,
        region=profile.region,
        drinks_alcohol=profile.drinks_alcohol,
        smokes=profile.smokes,
        is_non_veg=profile.is_non_veg,
        does_gym=profile.does_gym,
        creatine_info=profile.creatine_info,
        protein_info=profile.protein_info,
        food_likes=list(profile.food_likes),
        food_dislikes=list(profile.food_dislikes),
        allergies=list(profile.allergies),
        plan_status=profile.plan_status,
        plan_job_id=profile.plan_job_id,
        email_reminders_enabled=bool(profile.email_reminders_enabled),
        goal_type=goal_type,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def list_profiles_for_user(db: Session, user_id: uuid.UUID) -> list[Profile]:
    """Return all profiles for a user with goal eagerly loaded."""

    stmt: Select[tuple[Profile]] = (
        select(Profile)
        .where(Profile.user_id == user_id)
        .options(selectinload(Profile.goal))
        .order_by(Profile.created_at.asc())
    )
    return list(db.execute(stmt).scalars().all())


def count_profiles_for_user(db: Session, user_id: uuid.UUID) -> int:
    """Count profiles owned by user."""

    stmt = select(func.count()).select_from(Profile).where(Profile.user_id == user_id)
    return int(db.execute(stmt).scalar_one())


def get_profile_for_user(
    db: Session,
    *,
    profile_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Profile | None:
    """Fetch profile if it exists and belongs to the user."""

    stmt = (
        select(Profile)
        .where(Profile.id == profile_id, Profile.user_id == user_id)
        .options(selectinload(Profile.goal))
    )
    return db.execute(stmt).scalar_one_or_none()


def create_profile(db: Session, *, user: User, body: ProfileCreate) -> Profile:
    """Create a profile enforcing max count and server-side BMI."""

    if count_profiles_for_user(db, user.id) >= MAX_PROFILES_PER_USER:
        raise ValueError(f"Maximum of {MAX_PROFILES_PER_USER} profiles per account.")

    bmi = compute_bmi(weight_kg=body.weight_kg, height_cm=body.height_cm)
    avatar = body.avatar_color or random.choice(AVATAR_COLORS)

    profile = Profile(
        user_id=user.id,
        name=body.name.strip(),
        avatar_color=avatar,
        age=body.age,
        height_cm=body.height_cm,
        weight_kg=body.weight_kg,
        bmi=bmi,
        profession=body.profession,
        country=body.country.strip(),
        region=body.region.strip() if body.region else None,
        drinks_alcohol=body.drinks_alcohol,
        smokes=body.smokes,
        is_non_veg=body.is_non_veg,
        does_gym=body.does_gym,
        creatine_info=body.creatine_info,
        protein_info=body.protein_info,
        food_likes=list(body.food_likes),
        food_dislikes=list(body.food_dislikes),
        allergies=list(body.allergies),
        email_reminders_enabled=body.email_reminders_enabled,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    logger.info("Profile created.", extra={"profile_id": str(profile.id), "user_id": str(user.id)})
    return profile


def update_profile(
    db: Session,
    *,
    profile: Profile,
    body: ProfileUpdate,
) -> Profile:
    """Apply partial updates and recalculate BMI when size fields change."""

    data = body.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(profile, field, value)

    if "height_cm" in data or "weight_kg" in data:
        profile.bmi = compute_bmi(weight_kg=profile.weight_kg, height_cm=profile.height_cm)

    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


def delete_profile(db: Session, *, profile: Profile) -> None:
    """Delete a profile (cascades to children in DB)."""

    db.delete(profile)
    db.commit()
    logger.info("Profile deleted.", extra={"profile_id": str(profile.id)})
