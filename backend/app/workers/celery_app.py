"""Celery application wired to Redis (PRD Phase 6)."""

from __future__ import annotations

import os
import sys

from celery import Celery
from celery.schedules import crontab

from app.config import settings

# Prefork/spawn pools use OS semaphores that fail on Windows (WinError 5).
_DEFAULT_WORKER_POOL = "solo" if sys.platform == "win32" else "prefork"
WORKER_POOL = os.environ.get("CELERY_WORKER_POOL", _DEFAULT_WORKER_POOL).strip() or _DEFAULT_WORKER_POOL

celery_app = Celery(
    "fittrack",
    broker=settings.redis_url,
    backend=settings.redis_url,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    broker_connection_retry_on_startup=True,
    worker_pool=WORKER_POOL,
    worker_concurrency=1 if WORKER_POOL == "solo" else os.cpu_count() or 4,
    beat_schedule={
        "daily-meal-reminders-utc-20": {
            "task": "fittrack.send_daily_meal_reminders",
            "schedule": crontab(hour=20, minute=0),
        },
        "weekly-summary-sunday-utc-20": {
            "task": "fittrack.send_weekly_summary_emails",
            "schedule": crontab(hour=20, minute=0, day_of_week="sunday"),
        },
    },
)

# Register task modules (avoid include= circular import with tasks importing this app).
import importlib

importlib.import_module("app.workers.tasks")
importlib.import_module("app.workers.reminder_tasks")
