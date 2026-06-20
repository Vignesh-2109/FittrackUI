"""Tests for /api/v1/auth endpoints."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient


def test_register_duplicate_email(client: TestClient) -> None:
    """Second registration with same email returns 400."""

    email = f"dup-{uuid.uuid4().hex[:12]}@example.com"
    body = {"email": email, "password": "password12", "name": "Dup User"}
    r1 = client.post("/api/v1/auth/register", json=body)
    assert r1.status_code == 201, r1.text
    r2 = client.post("/api/v1/auth/register", json=body)
    assert r2.status_code == 400
    assert "already exists" in r2.json()["detail"].lower()


def test_register_login_me_happy_path(client: TestClient) -> None:
    """Register, login, and /me with Bearer token succeed."""

    email = f"user-{uuid.uuid4().hex[:12]}@example.com"
    password = "securepass1"
    reg = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "name": "Test User"},
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == email

    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "wrong-password"},
    )
    assert bad_login.status_code == 401

    good_login = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert good_login.status_code == 200
    assert good_login.json()["user"]["email"] == email
