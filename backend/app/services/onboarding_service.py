"""Onboarding flows: goal, food preferences, plan status stubs."""

from __future__ import annotations

import logging

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.goal import Goal
from app.models.profile import Profile
from app.schemas.goal import (
    FoodPreferencesRequest,
    GoalFeasibilityPublic,
    GoalSetRequest,
    GoalSetResponse,
)

logger = logging.getLogger(__name__)


def _mock_feasibility(req: GoalSetRequest) -> GoalFeasibilityPublic:
    """Placeholder until OpenAI is wired (Phase 6)."""

    if req.type in ("muscle_gain", "strength_training"):
        return GoalFeasibilityPublic(
            feasibility="achievable",
            reason="Strength-focused goals look sustainable with consistent training.",
            ideal_kg_per_month=0.5,
            ideal_total_kg=2.0,
            ideal_months=6,
            tips=["Prioritize protein", "Progressive overload", "Rest days matter"],
        )

    delta = abs(req.current_weight_kg - (req.target_weight_kg or req.current_weight_kg))
    months = req.target_months or 1
    per_month = delta / max(months, 1)
    if per_month > 4:
        feas: GoalFeasibilityPublic = GoalFeasibilityPublic(
            feasibility="aggressive",
            reason="This pace is demanding; consider extending the timeline.",
            ideal_kg_per_month=min(per_month, 3.0),
            ideal_total_kg=delta,
            ideal_months=max(months, int(delta / 2.5) or months),
            tips=["Track weekly averages", "Keep protein high", "Sleep 7+ hours"],
        )
        return feas

    return GoalFeasibilityPublic(
        feasibility="achievable",
        reason="This goal looks realistic with steady habits.",
        ideal_kg_per_month=per_month,
        ideal_total_kg=delta,
        ideal_months=months,
        tips=["Walk daily", "Strength train 3x/week", "Whole foods first"],
    )


def upsert_goal_for_profile(
    db: Session,
    *,
    profile: Profile,
    body: GoalSetRequest,
) -> GoalSetResponse:
    """Create or replace the single goal row for a profile."""

    stmt = select(Goal).where(Goal.profile_id == profile.id)
    goal = db.execute(stmt).scalar_one_or_none()
    feasibility = _mock_feasibility(body)

    if goal is None:
        goal = Goal(
            profile_id=profile.id,
            type=body.type,
            current_weight_kg=body.current_weight_kg,
            target_weight_kg=body.target_weight_kg,
            target_months=body.target_months,
            ai_feasibility=feasibility.reason,
            ai_ideal_loss_kg=feasibility.ideal_total_kg,
        )
        db.add(goal)
    else:
        goal.type = body.type
        goal.current_weight_kg = body.current_weight_kg
        goal.target_weight_kg = body.target_weight_kg
        goal.target_months = body.target_months
        goal.ai_feasibility = feasibility.reason
        goal.ai_ideal_loss_kg = feasibility.ideal_total_kg

    db.commit()
    db.refresh(goal)
    logger.info("Goal saved.", extra={"profile_id": str(profile.id), "goal_type": body.type})

    return GoalSetResponse(
        id=goal.id,
        profile_id=goal.profile_id,
        type=goal.type,
        current_weight_kg=goal.current_weight_kg,
        target_weight_kg=goal.target_weight_kg,
        target_months=goal.target_months,
        feasibility=feasibility,
    )


def update_food_preferences(
    db: Session,
    *,
    profile: Profile,
    body: FoodPreferencesRequest,
) -> Profile:
    """Persist food-related profile fields."""

    profile.food_likes = list(body.food_likes)
    profile.food_dislikes = list(body.food_dislikes)
    profile.allergies = list(body.allergies)
    profile.creatine_info = body.creatine_info
    profile.protein_info = body.protein_info
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile
