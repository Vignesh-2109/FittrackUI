"""Tests for /api/v1/stats (Phase 9)."""

from __future__ import annotations

import uuid
from datetime import date, timedelta
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.daily_log import DailyLog

_PROFILE = {
    "name": "Stats User",
    "age": 29,
    "height_cm": 172,
    "weight_kg": 70,
    "profession": "Light activity",
    "country": "US",
    "region": None,
}


def _setup(client: TestClient, db_session: Session) -> tuple[str, str]:
    email = f"st-{uuid.uuid4().hex[:10]}@example.com"
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "securepass1", "name": "S"},
    )
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    cr = client.post("/api/v1/profiles", json=_PROFILE, headers=headers)
    pid = cr.json()["id"]
    return token, pid


def test_weekly_stats_shape(client: TestClient, db_session: Session) -> None:
    token, pid = _setup(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}
    pid_u = uuid.UUID(pid)
    d0 = date.today() - timedelta(days=1)
    db_session.add(
        DailyLog(
            profile_id=pid_u,
            log_date=d0,
            total_calories=2000,
            total_protein_g=120,
            total_carbs_g=200,
            total_fats_g=60,
        )
    )
    db_session.commit()

    r = client.get(f"/api/v1/stats/{pid}/weekly", headers=headers)
    assert r.status_code == 200
    data = r.json()
    assert "days" in data and len(data["days"]) == 7


def test_monthly_has_weeks(client: TestClient, db_session: Session) -> None:
    token, pid = _setup(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}
    r = client.get(f"/api/v1/stats/{pid}/monthly", headers=headers)
    assert r.status_code == 200
    assert "weeks" in r.json() and "days" in r.json()


@patch("app.routers.stats.ai_service.weekly_analysis_json")
def test_ai_analysis(mock_ai, client: TestClient, db_session: Session) -> None:
    mock_ai.return_value = {
        "headline": "Solid week",
        "adherence_score": 82,
        "bullets": ["a", "b", "c"],
    }
    token, pid = _setup(client, db_session)
    headers = {"Authorization": f"Bearer {token}"}
    r = client.post(f"/api/v1/stats/{pid}/ai-analysis", headers=headers)
    assert r.status_code == 200
    assert r.json()["adherence_score"] == 82
