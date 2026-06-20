"""Tests for /api/v1/profiles and onboarding sub-routes."""

from __future__ import annotations

import uuid
from unittest.mock import MagicMock, patch

from fastapi.testclient import TestClient

_PROFILE_BODY = {
    "name": "Test Profile",
    "age": 30,
    "height_cm": 180,
    "weight_kg": 80,
    "profession": "Moderate activity",
    "country": "US",
    "region": None,
}


def _register_and_token(client: TestClient) -> tuple[str, str]:
    email = f"prof-{uuid.uuid4().hex[:12]}@example.com"
    password = "securepass1"
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "name": "Prof User"},
    )
    assert reg.status_code == 201, reg.text
    return reg.json()["access_token"], email


@patch("app.routers.onboarding.generate_fitness_plan")
def test_profiles_crud_and_onboarding(mock_generate, client: TestClient) -> None:
    """Create profile, goal, food prefs; queue plan (Celery mocked) and status."""

    async_result = MagicMock()
    async_result.id = "test-celery-job-id"
    mock_generate.delay = MagicMock(return_value=async_result)

    token, _ = _register_and_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    create = client.post("/api/v1/profiles", json=_PROFILE_BODY, headers=headers)
    assert create.status_code == 201, create.text
    profile_id = create.json()["id"]
    assert create.json()["bmi"] > 0
    assert create.json()["food_likes"] == []
    assert create.json().get("email_reminders_enabled") is False

    listed = client.get("/api/v1/profiles", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    one = client.get(f"/api/v1/profiles/{profile_id}", headers=headers)
    assert one.status_code == 200
    assert one.json()["name"] == "Test Profile"

    goal_body = {
        "type": "weight_loss",
        "current_weight_kg": 90,
        "target_weight_kg": 75,
        "target_months": 4,
    }
    goal = client.post(
        f"/api/v1/profiles/{profile_id}/goal",
        json=goal_body,
        headers=headers,
    )
    assert goal.status_code == 200, goal.text
    g = goal.json()
    assert g["type"] == "weight_loss"
    assert "feasibility" in g and "tips" in g["feasibility"]

    food = client.post(
        f"/api/v1/profiles/{profile_id}/food-preferences",
        json={
            "food_likes": ["  oats  ", "berries"],
            "food_dislikes": [],
            "allergies": ["peanuts"],
            "creatine_info": {"interested": True},
            "protein_info": None,
        },
        headers=headers,
    )
    assert food.status_code == 200, food.text
    assert food.json()["food_likes"] == ["oats", "berries"]
    assert food.json()["allergies"] == ["peanuts"]
    assert food.json()["creatine_info"] == {"interested": True}

    status_r = client.get(f"/api/v1/profiles/{profile_id}/plan-status", headers=headers)
    assert status_r.status_code == 200
    assert status_r.json()["status"] == "pending"

    gen = client.post(f"/api/v1/profiles/{profile_id}/generate-plan", headers=headers)
    assert gen.status_code == 200, gen.text
    body = gen.json()
    assert body["job_id"] == "test-celery-job-id"
    assert "poll" in body["detail"].lower() or "started" in body["detail"].lower()
    mock_generate.delay.assert_called_once_with(profile_id)

    status2 = client.get(f"/api/v1/profiles/{profile_id}/plan-status", headers=headers)
    assert status2.status_code == 200
    assert status2.json()["status"] == "generating"
    assert status2.json()["job_id"] == "test-celery-job-id"

    with patch("app.workers.celery_app.celery_app.control.revoke") as mock_revoke:
        cancel = client.post(f"/api/v1/profiles/{profile_id}/cancel-plan", headers=headers)
    assert cancel.status_code == 200, cancel.text
    cancel_body = cancel.json()
    assert cancel_body["status"] == "pending"
    assert cancel_body["job_id"] == "test-celery-job-id"
    assert "stopped" in cancel_body["detail"].lower() or "reset" in cancel_body["detail"].lower()
    mock_revoke.assert_called_once_with("test-celery-job-id", terminate=True)

    status3 = client.get(f"/api/v1/profiles/{profile_id}/plan-status", headers=headers)
    assert status3.status_code == 200
    assert status3.json()["status"] == "pending"
    assert status3.json()["job_id"] is None

    profile_patch = client.patch(
        f"/api/v1/profiles/{profile_id}",
        json={"name": "Updated"},
        headers=headers,
    )
    assert profile_patch.status_code == 200
    assert profile_patch.json()["name"] == "Updated"

    delete = client.delete(f"/api/v1/profiles/{profile_id}", headers=headers)
    assert delete.status_code == 204


def test_profile_not_found_for_other_user(client: TestClient) -> None:
    """Another user cannot read or mutate a profile they do not own."""

    token_a, _ = _register_and_token(client)
    token_b, _ = _register_and_token(client)
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    create = client.post("/api/v1/profiles", json=_PROFILE_BODY, headers=headers_a)
    assert create.status_code == 201
    profile_id = create.json()["id"]

    for method, path, body in [
        ("GET", f"/api/v1/profiles/{profile_id}", None),
        ("PATCH", f"/api/v1/profiles/{profile_id}", {"name": "Hijack"}),
        ("DELETE", f"/api/v1/profiles/{profile_id}", None),
        ("POST", f"/api/v1/profiles/{profile_id}/goal", {"type": "muscle_gain", "current_weight_kg": 80}),
        (
            "POST",
            f"/api/v1/profiles/{profile_id}/food-preferences",
            {"food_likes": [], "food_dislikes": [], "allergies": []},
        ),
        ("GET", f"/api/v1/profiles/{profile_id}/plan-status", None),
        ("POST", f"/api/v1/profiles/{profile_id}/generate-plan", None),
        ("POST", f"/api/v1/profiles/{profile_id}/cancel-plan", None),
        ("POST", f"/api/v1/profiles/{profile_id}/email/test", None),
    ]:
        kwargs: dict = {"headers": headers_b}
        if body is not None:
            kwargs["json"] = body
        elif method == "POST" and path.endswith("/email/test"):
            kwargs["json"] = {}
        r = client.request(method, path, **kwargs)
        assert r.status_code == 404, (method, path, r.text)


@patch("app.services.email_service.send_html_email")
def test_profile_email_test_endpoint(mock_send, client: TestClient) -> None:
    """POST /profiles/{id}/email/test sends via Resend wrapper (mocked)."""

    token, _ = _register_and_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    create = client.post("/api/v1/profiles", json=_PROFILE_BODY, headers=headers)
    assert create.status_code == 201
    profile_id = create.json()["id"]

    r = client.post(f"/api/v1/profiles/{profile_id}/email/test", json={}, headers=headers)
    assert r.status_code == 200, r.text
    assert "sent" in r.json()["detail"].lower()
    mock_send.assert_called_once()
