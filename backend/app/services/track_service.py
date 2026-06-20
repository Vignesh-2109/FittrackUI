"""Daily logs, meal entries, workouts, weight (Phase 8)."""

from __future__ import annotations

import uuid
from datetime import date
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.daily_log import DailyLog
from app.models.gym_schedule import GymSchedule
from app.models.meal_entry import MealEntry
from app.models.meal_plan import MealPlan
from app.models.profile import Profile
from app.models.weight_log import WeightLog
from app.models.workout_log import WorkoutLog
from app.schemas.track import DailyBundleResponse, MacroTargetsPublic, MealEntryCreate, MealEntryPublic
from app.services import ai_service, plans_service

def _normalize_items_for_ai(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for it in items:
        name = str(it.get("food_item") or it.get("name") or "").strip()
        grams = float(it.get("grams") or 0)
        if name and grams > 0:
            out.append({"food_item": name, "grams": grams})
    return out


def _items_for_db(items: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Store PRD-shaped [{ food_item, grams }]."""

    return [
        {"food_item": str(it.get("food_item", "")), "grams": float(it.get("grams", 0))}
        for it in items
        if str(it.get("food_item", "")).strip()
    ]


def _recompute_daily_totals(db: Session, daily_log: DailyLog) -> None:
    db.refresh(daily_log, attribute_names=["meal_entries"])
    tc = tp = tcarbs = tf = 0.0
    for m in daily_log.meal_entries:
        tc += float(m.calories or 0)
        tp += float(m.protein_g or 0)
        tcarbs += float(m.carbs_g or 0)
        tf += float(m.fats_g or 0)
    daily_log.total_calories = int(round(tc))
    daily_log.total_protein_g = round(tp, 2)
    daily_log.total_carbs_g = round(tcarbs, 2)
    daily_log.total_fats_g = round(tf, 2)
    db.add(daily_log)


def _planned_gym_day(gym: GymSchedule | None, log_date: date) -> dict[str, Any] | None:
    if gym is None:
        return None
    data = gym.schedule_data or {}
    days = data.get("days")
    if not isinstance(days, list):
        return None
    weekday = log_date.strftime("%A")
    for day in days:
        if not isinstance(day, dict):
            continue
        label = str(day.get("day", "")).strip()
        if label.lower() == weekday.lower() or label.lower().startswith(weekday[:3].lower()):
            return day
    return None


def _meal_targets(db: Session, profile_id: uuid.UUID) -> MacroTargetsPublic | None:
    mp = plans_service.get_active_meal_plan(db, profile_id=profile_id)
    if mp is None or not mp.plan_data:
        return None
    dt = mp.plan_data.get("daily_targets")
    if not isinstance(dt, dict):
        return None
    try:
        return MacroTargetsPublic(
            calories=int(dt["calories"]),
            protein_g=int(dt["protein_g"]),
            carbs_g=int(dt["carbs_g"]),
            fats_g=int(dt["fats_g"]),
        )
    except (KeyError, TypeError, ValueError):
        return None


def build_daily_bundle(
    db: Session,
    *,
    profile: Profile,
    log_date: date,
) -> DailyBundleResponse:
    stmt = (
        select(DailyLog)
        .where(DailyLog.profile_id == profile.id, DailyLog.log_date == log_date)
        .options(selectinload(DailyLog.meal_entries))
    )
    log = db.execute(stmt).scalar_one_or_none()

    gym = plans_service.get_active_gym_schedule(db, profile_id=profile.id)
    planned = _planned_gym_day(gym, log_date)

    w_stmt = select(WeightLog).where(WeightLog.profile_id == profile.id, WeightLog.log_date == log_date)
    wl = db.execute(w_stmt).scalar_one_or_none()

    wo_stmt = select(WorkoutLog).where(WorkoutLog.profile_id == profile.id, WorkoutLog.log_date == log_date)
    wol = db.execute(wo_stmt).scalar_one_or_none()

    targets = _meal_targets(db, profile.id)

    if log is None:
        return DailyBundleResponse(
            log_date=log_date,
            daily_log_id=None,
            total_calories=0,
            total_protein_g=0.0,
            total_carbs_g=0.0,
            total_fats_g=0.0,
            notes=None,
            meal_entries=[],
            targets=targets,
            planned_workout=planned,
            workout_log=(
                {
                    "id": str(wol.id),
                    "day_label": wol.day_label,
                    "exercises": wol.exercises,
                    "notes": wol.notes,
                }
                if wol
                else None
            ),
            weight_kg=wl.weight_kg if wl else None,
        )

    entries = [MealEntryPublic.model_validate(m) for m in sorted(log.meal_entries, key=lambda x: x.created_at)]
    return DailyBundleResponse(
        log_date=log_date,
        daily_log_id=log.id,
        total_calories=log.total_calories,
        total_protein_g=log.total_protein_g,
        total_carbs_g=log.total_carbs_g,
        total_fats_g=log.total_fats_g,
        notes=log.notes,
        meal_entries=entries,
        targets=targets,
        planned_workout=planned,
        workout_log=(
            {
                "id": str(wol.id),
                "day_label": wol.day_label,
                "exercises": wol.exercises,
                "notes": wol.notes,
            }
            if wol
            else None
        ),
        weight_kg=wl.weight_kg if wl else None,
    )


def get_or_create_daily_log(db: Session, *, profile_id: uuid.UUID, log_date: date) -> DailyLog:
    stmt = select(DailyLog).where(DailyLog.profile_id == profile_id, DailyLog.log_date == log_date)
    existing = db.execute(stmt).scalar_one_or_none()
    if existing:
        return existing
    log = DailyLog(
        profile_id=profile_id,
        log_date=log_date,
        total_calories=0,
        total_protein_g=0.0,
        total_carbs_g=0.0,
        total_fats_g=0.0,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def add_meal_entry_with_ai(
    db: Session,
    *,
    profile: Profile,
    body: MealEntryCreate,
) -> tuple[MealEntry, DailyBundleResponse]:
    ai_items = _normalize_items_for_ai([it.model_dump() for it in body.items])
    if not ai_items:
        raise ValueError("No valid food items.")

    macro = ai_service.calculate_meal_macros_json(meal_title=body.meal_title, items=ai_items)
    totals = macro["meal_totals"]

    daily = get_or_create_daily_log(db, profile_id=profile.id, log_date=body.log_date)

    stored_items = _items_for_db(macro["items"])
    entry = MealEntry(
        daily_log_id=daily.id,
        meal_title=body.meal_title.strip(),
        items=stored_items,
        calories=float(totals["calories"]),
        protein_g=float(totals["protein_g"]),
        carbs_g=float(totals["carbs_g"]),
        fats_g=float(totals["fats_g"]),
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    _recompute_daily_totals(db, daily)
    db.commit()
    db.refresh(daily)

    bundle = build_daily_bundle(db, profile=profile, log_date=body.log_date)
    return entry, bundle


def upsert_workout_log(
    db: Session,
    *,
    profile_id: uuid.UUID,
    log_date: date,
    day_label: str | None,
    exercises: list[dict[str, Any]],
    notes: str | None,
) -> WorkoutLog:
    stmt = select(WorkoutLog).where(WorkoutLog.profile_id == profile_id, WorkoutLog.log_date == log_date)
    row = db.execute(stmt).scalar_one_or_none()
    if row is None:
        row = WorkoutLog(
            profile_id=profile_id,
            log_date=log_date,
            day_label=day_label,
            exercises=list(exercises),
            notes=notes,
        )
        db.add(row)
    else:
        row.day_label = day_label
        row.exercises = list(exercises)
        row.notes = notes
        db.add(row)
    db.commit()
    db.refresh(row)
    return row


def upsert_weight_log(db: Session, *, profile_id: uuid.UUID, log_date: date, weight_kg: float) -> WeightLog:
    stmt = select(WeightLog).where(WeightLog.profile_id == profile_id, WeightLog.log_date == log_date)
    row = db.execute(stmt).scalar_one_or_none()
    if row is None:
        row = WeightLog(profile_id=profile_id, log_date=log_date, weight_kg=weight_kg)
        db.add(row)
    else:
        row.weight_kg = weight_kg
        db.add(row)
    db.commit()
    db.refresh(row)
    return row
