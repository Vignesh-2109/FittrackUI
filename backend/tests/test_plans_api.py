"""Tests for /api/v1/plans endpoints (Phase 7)."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.gym_schedule import GymSchedule
from app.models.meal_plan import MealPlan

_PROFILE_BODY = {
    "name": "Plan API Profile",
    "age": 28,
    "height_cm": 170,
    "weight_kg": 72,
    "profession": "Light activity",
    "country": "US",
    "region": None,
}

_MEAL = {
    "daily_targets": {"calories": 2000, "protein_g": 150, "carbs_g": 200, "fats_g": 60},
    "days": [
        {
            "day": f"D{i}",
            "is_gym_day": False,
            "meals": [
                {
                    "meal": "Lunch",
                    "time": "12:00",
                    "items": [
                        {
                            "name": "Rice",
                            "grams": 200,
                            "state": "cooked",
                            "calories": 260,
                            "protein_g": 5,
                            "carbs_g": 58,
                            "fats_g": 1,
                        }
                    ],
                    "meal_totals": {"calories": 260, "protein_g": 5, "carbs_g": 58, "fats_g": 1},
                }
            ],
            "day_totals": {"calories": 260, "protein_g": 5, "carbs_g": 58, "fats_g": 1},
        }
        for i in range(7)
    ],
}

_GYM = {
    "days": [
        {
            "day": f"G{i}",
            "is_rest_day": i == 6,
            "focus": "Legs" if i != 6 else "Rest",
            "exercises": []
            if i == 6
            else [{"name": "Leg press", "sets": 3, "reps": "10", "rest_seconds": 90, "notes": ""}],
        }
        for i in range(7)
    ],
}


def _register_token(client: TestClient) -> str:
    email = f"plans-{uuid.uuid4().hex[:10]}@example.com"
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "securepass1", "name": "Plans User"},
    )
    assert reg.status_code == 201, reg.text
    return reg.json()["access_token"]


def test_plans_get_404_without_rows(client: TestClient) -> None:
    token = _register_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    create = client.post("/api/v1/profiles", json=_PROFILE_BODY, headers=headers)
    assert create.status_code == 201
    pid = create.json()["id"]

    m = client.get(f"/api/v1/plans/{pid}/meal", headers=headers)
    assert m.status_code == 404
    g = client.get(f"/api/v1/plans/{pid}/gym", headers=headers)
    assert g.status_code == 404


def test_plans_get_and_patch(client: TestClient, db_session: Session) -> None:
    token = _register_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    create = client.post("/api/v1/profiles", json=_PROFILE_BODY, headers=headers)
    assert create.status_code == 201
    pid = uuid.UUID(create.json()["id"])

    db_session.add(
        MealPlan(
            profile_id=pid,
            version=1,
            is_active=True,
            plan_data=_MEAL,
            daily_calories=2000,
            daily_protein_g=150,
            daily_carbs_g=200,
            daily_fats_g=60,
        )
    )
    db_session.add(
        GymSchedule(
            profile_id=pid,
            version=1,
            is_active=True,
            schedule_data=_GYM,
        )
    )
    db_session.commit()

    gm = client.get(f"/api/v1/plans/{pid}/meal", headers=headers)
    assert gm.status_code == 200
    assert gm.json()["plan_data"]["daily_targets"]["calories"] == 2000

    gg = client.get(f"/api/v1/plans/{pid}/gym", headers=headers)
    assert gg.status_code == 200
    assert len(gg.json()["schedule_data"]["days"]) == 7

    meal2 = {**_MEAL, "daily_targets": {**_MEAL["daily_targets"], "calories": 1900}}
    meal2["days"][0]["day"] = "Monday"
    patch_m = client.patch(
        f"/api/v1/plans/{pid}/meal",
        headers=headers,
        json={"plan_data": meal2},
    )
    assert patch_m.status_code == 200, patch_m.text
    assert patch_m.json()["daily_calories"] == 1900
    assert patch_m.json()["plan_data"]["days"][0]["day"] == "Monday"

    gym2 = {**_GYM}
    gym2["days"][0]["focus"] = "Upper"
    patch_g = client.patch(
        f"/api/v1/plans/{pid}/gym",
        headers=headers,
        json={"schedule_data": gym2},
    )
    assert patch_g.status_code == 200
    assert patch_g.json()["schedule_data"]["days"][0]["focus"] == "Upper"


def test_plans_patch_validation_400(client: TestClient, db_session: Session) -> None:
    token = _register_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    create = client.post("/api/v1/profiles", json=_PROFILE_BODY, headers=headers)
    pid = uuid.UUID(create.json()["id"])
    db_session.add(
        MealPlan(
            profile_id=pid,
            version=1,
            is_active=True,
            plan_data=_MEAL,
            daily_calories=2000,
            daily_protein_g=150,
            daily_carbs_g=200,
            daily_fats_g=60,
        )
    )
    db_session.commit()

    bad = {**_MEAL, "days": _MEAL["days"][:3]}
    r = client.patch(
        f"/api/v1/plans/{pid}/meal",
        headers=headers,
        json={"plan_data": bad},
    )
    assert r.status_code == 400


def test_plans_other_user_404(client: TestClient, db_session: Session) -> None:
    token_a = _register_token(client)
    token_b = _register_token(client)
    ha = {"Authorization": f"Bearer {token_a}"}
    hb = {"Authorization": f"Bearer {token_b}"}
    create = client.post("/api/v1/profiles", json=_PROFILE_BODY, headers=ha)
    pid = uuid.UUID(create.json()["id"])
    db_session.add(
        MealPlan(
            profile_id=pid,
            version=1,
            is_active=True,
            plan_data=_MEAL,
            daily_calories=2000,
            daily_protein_g=150,
            daily_carbs_g=200,
            daily_fats_g=60,
        )
    )
    db_session.commit()

    r = client.get(f"/api/v1/plans/{pid}/meal", headers=hb)
    assert r.status_code == 404
