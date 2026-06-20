"""Tests for /api/v1/track (Phase 8)."""

from __future__ import annotations

import uuid
from datetime import date, timedelta
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.daily_log import DailyLog

_PROFILE = {
    "name": "Track User",
    "age": 30,
    "height_cm": 175,
    "weight_kg": 75,
    "profession": "Light activity",
    "country": "US",
    "region": None,
}

_MACRO = {
    "items": [
        {
            "food_item": "Egg",
            "grams": 50,
            "calories": 72,
            "protein_g": 6.3,
            "carbs_g": 0.4,
            "fats_g": 5.0,
        }
    ],
    "meal_totals": {"calories": 72, "protein_g": 6.3, "carbs_g": 0.4, "fats_g": 5.0},
}


def _token_and_profile(client: TestClient, db_session: Session) -> tuple[str, str]:
    email = f"tr-{uuid.uuid4().hex[:10]}@example.com"
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "securepass1", "name": "T"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    cr = client.post("/api/v1/profiles", json=_PROFILE, headers=headers)
    assert cr.status_code == 201
    pid = cr.json()["id"]
    return token, pid


def test_daily_empty_bundle(client: TestClient, db_session: Session) -> None:
    token, pid = _token_and_profile(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}
    today = date.today().isoformat()
    r = client.get(f"/api/v1/track/{pid}/daily?date={today}", headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body["meal_entries"] == []
    assert body["total_calories"] == 0


@patch("app.services.track_service.ai_service.calculate_meal_macros_json")
def test_meal_entry_creates_log(mock_macro, client: TestClient, db_session: Session) -> None:
    mock_macro.return_value = _MACRO
    token, pid = _token_and_profile(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}
    log_date = date.today().isoformat()
    r = client.post(
        f"/api/v1/track/{pid}/meal-entry",
        headers=headers,
        json={
            "log_date": log_date,
            "meal_title": "Breakfast",
            "items": [{"food_item": "Egg", "grams": 50}],
        },
    )
    assert r.status_code == 201, r.text
    assert r.json()["meal_entry"]["meal_title"] == "Breakfast"
    assert r.json()["daily"]["total_calories"] == 72

    d2 = client.get(f"/api/v1/track/{pid}/daily?date={log_date}", headers=headers)
    assert d2.status_code == 200
    assert len(d2.json()["meal_entries"]) == 1


def test_workout_and_weight_upsert(client: TestClient, db_session: Session) -> None:
    token, pid = _token_and_profile(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}
    d = date.today().isoformat()
    w = client.post(
        f"/api/v1/track/{pid}/weight",
        headers=headers,
        json={"log_date": d, "weight_kg": 74.5},
    )
    assert w.status_code == 200
    assert w.json()["weight_kg"] == 74.5

    wo = client.post(
        f"/api/v1/track/{pid}/workout",
        headers=headers,
        json={
            "log_date": d,
            "day_label": "Push",
            "exercises": [{"name": "Bench", "planned_sets": 3, "actual_sets": 3, "done": True}],
        },
    )
    assert wo.status_code == 200
    assert wo.json()["exercises"][0]["name"] == "Bench"

    daily = client.get(f"/api/v1/track/{pid}/daily?date={d}", headers=headers)
    assert daily.json()["weight_kg"] == 74.5
    assert daily.json()["workout_log"] is not None
