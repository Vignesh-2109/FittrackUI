"""Transactional email via Resend (Phase 10)."""

from __future__ import annotations

import logging

import resend

from app.config import settings

logger = logging.getLogger(__name__)


def _ensure_configured() -> tuple[str, str]:
    if not settings.resend_api_key or not settings.resend_from_email:
        msg = "RESEND_API_KEY and RESEND_FROM_EMAIL must be set to send email."
        raise RuntimeError(msg)
    return settings.resend_api_key, settings.resend_from_email


def send_html_email(*, to: str, subject: str, html: str) -> None:
    """Send a single HTML email."""

    api_key, from_email = _ensure_configured()
    resend.api_key = api_key
    params: dict = {
        "from": from_email,
        "to": [to],
        "subject": subject,
        "html": html,
    }
    resend.Emails.send(params)
    logger.info("Email sent.", extra={"to": to, "subject": subject})


def daily_reminder_html(*, profile_name: str, app_url: str) -> str:
    return f"""<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;background:#0d0d0d;color:#eee;padding:24px;">
<h1 style="color:#00ff87;">FitTrack — daily reminder</h1>
<p>Hi — we have not seen any meals logged today for <strong>{profile_name}</strong>.</p>
<p>Open your <a href="{app_url}" style="color:#4d9fff;">dashboard</a> and log your day.</p>
<p style="color:#888;font-size:12px;">You can turn these emails off in profile settings.</p>
</body></html>"""


def weekly_summary_html(*, profile_name: str, rows_html: str, app_url: str) -> str:
    return f"""<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;background:#0d0d0d;color:#eee;padding:24px;">
<h1 style="color:#00ff87;">FitTrack — weekly summary</h1>
<p>Here is your last 7 days for <strong>{profile_name}</strong>:</p>
<table style="width:100%;border-collapse:collapse;margin-top:12px;">{rows_html}</table>
<p><a href="{app_url}" style="color:#4d9fff;">Open FitTrack</a></p>
</body></html>"""


def send_test_reminder_email(*, to: str, profile_name: str) -> None:
    """Manual test send (PRD 10.7)."""

    app_url = settings.frontend_url
    send_html_email(
        to=to,
        subject="FitTrack — test reminder",
        html=daily_reminder_html(profile_name=profile_name, app_url=app_url),
    )
