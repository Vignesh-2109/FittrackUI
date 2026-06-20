"""Unit tests for plan generation persistence (AI mocked)."""

from __future__ import annotations

import uuid
from unittest.mock import patch

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.gym_schedule import GymSchedule
from app.models.meal_plan import MealPlan
from app.models.profile import Profile
from app.models.user import User
from app.services.plan_generation import run_generate_plan_for_profile

_SAMPLE_MEAL = {
    "daily_targets": {
        "calories": 2000,
        "protein_g": 150,
        "carbs_g": 200,
        "fats_g": 60,
    },
    "days": [
        {
            "day": f"Day {i}",
            "is_gym_day": False,
            "meals": [
                {
                    "meal": "Breakfast",
                    "time": "8:00",
                    "items": [
                        {
                            "name": "Oats",
                            "grams": 60,
                            "state": "dry",
                            "calories": 200,
                            "protein_g": 8,
                            "carbs_g": 36,
                            "fats_g": 4,
                        }
                    ],
                    "meal_totals": {"calories": 200, "protein_g": 8, "carbs_g": 36, "fats_g": 4},
                }
            ],
            "day_totals": {"calories": 200, "protein_g": 8, "carbs_g": 36, "fats_g": 4},
        }
        for i in range(7)
    ],
}

_SAMPLE_GYM = {
    "days": [
        {
            "day": f"Day {i}",
            "is_rest_day": i in (3, 6),
            "focus": "Rest" if i in (3, 6) else "Full body",
            "exercises": []
            if i in (3, 6)
            else [
                {
                    "name": "Squat",
                    "sets": 3,
                    "reps": "8",
                    "rest_seconds": 120,
                    "notes": "Depth",
                }
            ],
        }
        for i in range(7)
    ],
}


@pytest.fixture
def plan_user_and_profile(db_session: Session) -> tuple[User, Profile]:
    user = User(
        email=f"plan-{uuid.uuid4().hex[:10]}@example.com",
        name="Plan User",
        password_hash="dummy",
    )
    db_session.add(user)
    db_session.flush()
    profile = Profile(
        user_id=user.id,
        name="Plan Profile",
        avatar_color="#00FF87",
        age=32,
        height_cm=175,
        weight_kg=78,
        bmi=24.5,
        profession="Moderate activity",
        country="US",
        region=None,
        drinks_alcohol=False,
        smokes=False,
        is_non_veg=False,
        does_gym=True,
        creatine_info=None,
        protein_info=None,
        food_likes=["eggs"],
        food_dislikes=[],
        allergies=[],
    )
    db_session.add(profile)
    db_session.commit()
    db_session.refresh(profile)
    return user, profile


@patch("app.services.plan_generation.ai_service.generate_gym_schedule_json")
@patch("app.services.plan_generation.ai_service.generate_meal_plan_json")
def test_run_generate_plan_persists_rows(
    mock_meal: object,
    mock_gym: object,
    db_session: Session,
    plan_user_and_profile: tuple[User, Profile],
) -> None:
    mock_meal.return_value = _SAMPLE_MEAL
    mock_gym.return_value = _SAMPLE_GYM

    _, profile = plan_user_and_profile
    task_id = "unit-test-task-id"
    profile.plan_job_id = task_id
    profile.plan_status = "generating"
    db_session.add(profile)
    db_session.commit()

    run_generate_plan_for_profile(db_session, profile_id=profile.id, celery_task_id=task_id)

    db_session.expire_all()
    p2 = db_session.get(Profile, profile.id)
    assert p2 is not None
    assert p2.plan_status == "ready"

    meals = list(
        db_session.scalars(
            select(MealPlan).where(MealPlan.profile_id == profile.id, MealPlan.is_active.is_(True))
        ).all()
    )
    gyms = list(
        db_session.scalars(
            select(GymSchedule).where(GymSchedule.profile_id == profile.id, GymSchedule.is_active.is_(True))
        ).all()
    )
    assert len(meals) == 1
    assert len(gyms) == 1
    assert meals[0].daily_calories == 2000
    assert len(meals[0].plan_data["days"]) == 7
    assert len(gyms[0].schedule_data["days"]) == 7


@patch("app.services.plan_generation.ai_service.generate_gym_schedule_json")
@patch("app.services.plan_generation.ai_service.generate_meal_plan_json")
def test_stale_task_skips(
    mock_meal: object,
    mock_gym: object,
    db_session: Session,
    plan_user_and_profile: tuple[User, Profile],
) -> None:
    _, profile = plan_user_and_profile
    profile.plan_job_id = "expected-id"
    profile.plan_status = "generating"
    db_session.add(profile)
    db_session.commit()

    run_generate_plan_for_profile(db_session, profile_id=profile.id, celery_task_id="wrong-id")

    mock_meal.assert_not_called()
    mock_gym.assert_not_called()

    p = db_session.get(Profile, profile.id)
    assert p is not None
    assert p.plan_status == "generating"
