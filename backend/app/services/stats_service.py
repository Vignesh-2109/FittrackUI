"""Aggregated stats for charts (Phase 9)."""

from __future__ import annotations

import uuid
from collections import defaultdict
from datetime import date, timedelta
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.daily_log import DailyLog
from app.models.weight_log import WeightLog


def _day_slice(db: Session, profile_id: uuid.UUID, start: date, end: date) -> list[dict[str, Any]]:
    stmt = (
        select(DailyLog)
        .where(
            DailyLog.profile_id == profile_id,
            DailyLog.log_date >= start,
            DailyLog.log_date <= end,
        )
        .order_by(DailyLog.log_date)
    )
    logs = {row.log_date: row for row in db.execute(stmt).scalars().all()}

    w_stmt = (
        select(WeightLog)
        .where(
            WeightLog.profile_id == profile_id,
            WeightLog.log_date >= start,
            WeightLog.log_date <= end,
        )
        .order_by(WeightLog.log_date)
    )
    weights = {row.log_date: row.weight_kg for row in db.execute(w_stmt).scalars().all()}

    out: list[dict[str, Any]] = []
    d = start
    while d <= end:
        lg = logs.get(d)
        out.append(
            {
                "log_date": str(d),
                "total_calories": lg.total_calories if lg else 0,
                "total_protein_g": float(lg.total_protein_g) if lg else 0.0,
                "total_carbs_g": float(lg.total_carbs_g) if lg else 0.0,
                "total_fats_g": float(lg.total_fats_g) if lg else 0.0,
                "weight_kg": weights.get(d),
            }
        )
        d += timedelta(days=1)
    return out


def weekly_series(db: Session, *, profile_id: uuid.UUID, end: date) -> dict[str, Any]:
    start = end - timedelta(days=6)
    days = _day_slice(db, profile_id, start, end)
    return {"start": str(start), "end": str(end), "days": days}


def monthly_series(db: Session, *, profile_id: uuid.UUID, end: date) -> dict[str, Any]:
    start = end - timedelta(days=29)
    days = _day_slice(db, profile_id, start, end)

    buckets: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for pt in days:
        ld = date.fromisoformat(pt["log_date"])
        week_index = (ld - start).days // 7
        buckets[week_index].append(pt)

    weeks: list[dict[str, Any]] = []
    for wi in sorted(buckets.keys()):
        pts = buckets[wi]
        if not pts:
            continue
        cals = [p["total_calories"] for p in pts]
        proteins = [p["total_protein_g"] for p in pts]
        avg_cal = sum(cals) / len(cals) if cals else 0
        sum_p = sum(proteins)
        weeks.append(
            {
                "label": f"Week {wi + 1}",
                "start": pts[0]["log_date"],
                "end": pts[-1]["log_date"],
                "avg_calories": round(avg_cal, 1),
                "total_protein_g": round(sum_p, 1),
                "days_logged": len([p for p in pts if p["total_calories"] > 0]),
            }
        )

    return {"start": str(start), "end": str(end), "days": days, "weeks": weeks}


def build_analysis_context(db: Session, *, profile_id: uuid.UUID, end: date) -> list[dict[str, Any]]:
    """Last 7 days summary for AI."""

    start = end - timedelta(days=6)
    days = _day_slice(db, profile_id, start, end)
    return [
        {
            "date": p["log_date"],
            "calories": p["total_calories"],
            "protein_g": p["total_protein_g"],
            "weight_kg": p["weight_kg"],
        }
        for p in days
    ]
