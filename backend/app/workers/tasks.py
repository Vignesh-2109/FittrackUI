"""Background tasks."""

from __future__ import annotations

import uuid

from app.database import SessionLocal
from app.services.plan_generation import run_generate_plan_for_profile
from app.workers.celery_app import celery_app


@celery_app.task(bind=True, name="fittrack.generate_fitness_plan")
def generate_fitness_plan(self, profile_id: str) -> None:
    """Generate meal plan + gym schedule via OpenAI and persist to DB."""

    pid = uuid.UUID(profile_id)
    task_id = self.request.id
    db = SessionLocal()
    try:
        run_generate_plan_for_profile(db, profile_id=pid, celery_task_id=str(task_id))
    finally:
        db.close()
