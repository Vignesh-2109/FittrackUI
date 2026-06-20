"""Profile CRUD routes."""

from __future__ import annotations

import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models.user import User
from app.schemas.profile import ProfileCreate, ProfileResponse, ProfileUpdate
from app.services import email_service, profile_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/profiles", tags=["profiles"])


class EmailTestResponse(BaseModel):
    """Ack after sending a one-off test reminder (PRD 10.7)."""

    detail: str = Field(..., description="Human-readable result.")


@router.get("", response_model=list[ProfileResponse])
def list_profiles(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProfileResponse]:
    """List all profiles for the authenticated user."""

    profiles = profile_service.list_profiles_for_user(db, current_user.id)
    return [profile_service.profile_to_response(p) for p in profiles]


@router.post("", response_model=ProfileResponse, status_code=status.HTTP_201_CREATED)
def create_profile(
    body: ProfileCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Create a new profile."""

    try:
        profile = profile_service.create_profile(db, user=current_user, body=body)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception:
        logger.exception("Profile creation failed.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not create profile.",
        ) from None

    return profile_service.profile_to_response(profile)


@router.get("/{profile_id}", response_model=ProfileResponse)
def get_profile(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Return a single profile if owned by the current user."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")
    return profile_service.profile_to_response(profile)


@router.post("/{profile_id}/email/test", response_model=EmailTestResponse)
def send_test_reminder_email(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmailTestResponse:
    """Send a sample daily-reminder email to the signed-in user's email (Resend)."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    to = (current_user.email or "").strip()
    if not to:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your account has no email address.",
        )

    try:
        email_service.send_test_reminder_email(to=to, profile_name=profile.name)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception:
        logger.exception("Test email failed.", extra={"profile_id": str(profile_id)})
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not send test email.",
        ) from None

    return EmailTestResponse(detail="Test reminder sent to your account email.")


@router.patch("/{profile_id}", response_model=ProfileResponse)
def update_profile(
    profile_id: uuid.UUID,
    body: ProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileResponse:
    """Update profile fields."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    if not body.model_dump(exclude_unset=True):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update.",
        )

    updated = profile_service.update_profile(db, profile=profile, body=body)
    return profile_service.profile_to_response(updated)


@router.delete("/{profile_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_profile(
    profile_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    """Delete a profile owned by the current user."""

    profile = profile_service.get_profile_for_user(
        db, profile_id=profile_id, user_id=current_user.id
    )
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found")

    profile_service.delete_profile(db, profile=profile)
