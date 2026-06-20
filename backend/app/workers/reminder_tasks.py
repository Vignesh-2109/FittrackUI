"""Scheduled email reminders (Phase 10 — Resend)."""

from __future__ import annotations

import logging
from datetime import date, datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.database import SessionLocal
from app.models.daily_log import DailyLog
from app.models.profile import Profile
from app.config import settings
from app.services import email_service, stats_service
from app.workers.celery_app import celery_app

logger = logging.getLogger(__name__)


def _utc_today() -> date:
    return datetime.now(timezone.utc).date()


def _daily_log_for_date(db, *, profile_id, log_date: date) -> DailyLog | None:
    stmt = select(DailyLog).where(
        DailyLog.profile_id == profile_id,
        DailyLog.log_date == log_date,
    )
    return db.execute(stmt).scalar_one_or_none()


def _needs_daily_reminder(db, *, profile_id, today: date) -> bool:
    row = _daily_log_for_date(db, profile_id=profile_id, log_date=today)
    if row is None:
        return True
    return int(row.total_calories) <= 0


def _weekly_rows_html(series: dict) -> str:
    rows: list[str] = []
    for d in series.get("days", []):
        rows.append(
            "<tr>"
            f'<td style="padding:8px;border-bottom:1px solid #333;">{d.get("log_date", "")}</td>'
            f'<td style="padding:8px;border-bottom:1px solid #333;">{d.get("total_calories", 0)} kcal</td>'
            f'<td style="padding:8px;border-bottom:1px solid #333;">{float(d.get("total_protein_g") or 0):.0f} g protein</td>'
            "</tr>"
        )
    return "\n".join(rows) if rows else "<tr><td colspan='3'>No rows.</td></tr>"


@celery_app.task(name="fittrack.send_daily_meal_reminders")
def send_daily_meal_reminders() -> None:
    """8 PM UTC: email users who enabled reminders and logged no calories today (UTC date)."""

    today = _utc_today()
    db = SessionLocal()
    try:
        stmt = (
            select(Profile)
            .where(Profile.email_reminders_enabled.is_(True))
            .options(joinedload(Profile.user))
        )
        profiles = db.execute(stmt).unique().scalars().all()
        for profile in profiles:
            user = profile.user
            to = (user.email or "").strip()
            if not to:
                continue
            if not _needs_daily_reminder(db, profile_id=profile.id, today=today):
                continue
            try:
                email_service.send_html_email(
                    to=to,
                    subject=f"FitTrack — log meals for {profile.name}",
                    html=email_service.daily_reminder_html(
                        profile_name=profile.name,
                        app_url=settings.frontend_url,
                    ),
                )
            except Exception:
                logger.exception(
                    "Daily reminder send failed.",
                    extra={"profile_id": str(profile.id)},
                )
    finally:
        db.close()


@celery_app.task(name="fittrack.send_weekly_summary_emails")
def send_weekly_summary_emails() -> None:
    """Sunday 8 PM UTC: last-7-days macro table for profiles with reminders on."""

    end = _utc_today()
    db = SessionLocal()
    try:
        stmt = (
            select(Profile)
            .where(Profile.email_reminders_enabled.is_(True))
            .options(joinedload(Profile.user))
        )
        profiles = db.execute(stmt).unique().scalars().all()
        for profile in profiles:
            user = profile.user
            to = (user.email or "").strip()
            if not to:
                continue
            try:
                series = stats_service.weekly_series(db, profile_id=profile.id, end=end)
                rows_html = _weekly_rows_html(series)
                html = email_service.weekly_summary_html(
                    profile_name=profile.name,
                    rows_html=rows_html,
                    app_url=settings.frontend_url,
                )
                email_service.send_html_email(
                    to=to,
                    subject=f"FitTrack — weekly summary for {profile.name}",
                    html=html,
                )
            except Exception:
                logger.exception(
                    "Weekly summary send failed.",
                    extra={"profile_id": str(profile.id)},
                )
    finally:
        db.close()
