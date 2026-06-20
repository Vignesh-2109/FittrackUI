"""LLM calls for structured JSON plans (PRD Section 6) — SambaNova primary, OpenAI reserved."""

from __future__ import annotations

import json
import logging
import re
from typing import Any

import httpx

from app.config import settings
from app.models.profile import Profile
from app.models.user import User

logger = logging.getLogger(__name__)

CHAT_TIMEOUT_S = 30.0
MAX_TOKENS = 2000
STRUCTURED_TEMPERATURE = 0.3

MEAL_SYSTEM = """You are a certified nutritionist and meal planning expert. Generate a complete 7-day meal plan \
tailored to this user's profile, goals, country, and food preferences. \
Respond ONLY with valid JSON. No markdown, no explanation, no extra text outside JSON."""

GYM_SYSTEM = """You are a certified personal trainer. Create a 7-day gym schedule. \
Respond ONLY with valid JSON. No markdown, no explanation."""


def _strip_json_fences(raw: str) -> str:
    text = raw.strip()
    m = re.match(r"^```(?:json)?\s*([\s\S]*?)\s*```$", text, re.IGNORECASE)
    if m:
        return m.group(1).strip()
    return text


def _parse_json_response(raw: str) -> dict[str, Any]:
    cleaned = _strip_json_fences(raw)
    return json.loads(cleaned)


def _llm_provider() -> tuple[str, str, str]:
    """Return (api_key, base_url, model). SambaNova is used when SAMBANOVA_API_KEY is set."""

    if settings.sambanova_api_key:
        return settings.sambanova_api_key, settings.sambanova_base_url, settings.sambanova_model
    if settings.openai_api_key:
        return settings.openai_api_key, "https://api.openai.com/v1", settings.openai_model
    msg = "SAMBANOVA_API_KEY is not set (set it in backend/.env to enable AI features)."
    raise RuntimeError(msg)


def _chat_json(*, system: str, user: str) -> dict[str, Any]:
    api_key, base_url, model = _llm_provider()
    url = f"{base_url.rstrip('/')}/chat/completions"
    payload: dict[str, Any] = {
        "stream": False,
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": STRUCTURED_TEMPERATURE,
        "max_tokens": MAX_TOKENS,
    }
    if base_url.rstrip("/").endswith("openai.com/v1"):
        payload["response_format"] = {"type": "json_object"}

    logger.info("LLM chat request.", extra={"model": model, "provider_base": base_url})

    try:
        with httpx.Client(timeout=CHAT_TIMEOUT_S) as client:
            response = client.post(
                url,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json=payload,
            )
            response.raise_for_status()
            body = response.json()
    except httpx.HTTPStatusError as exc:
        logger.error(
            "LLM HTTP error.",
            extra={"status": exc.response.status_code, "body": exc.response.text[:500]},
            exc_info=True,
        )
        raise RuntimeError("AI service returned an error. Try again later.") from exc
    except httpx.TimeoutException as exc:
        logger.error("LLM request timed out.", exc_info=True)
        raise RuntimeError("AI request timed out. Try again later.") from exc
    except httpx.HTTPError as exc:
        logger.error("LLM request failed.", exc_info=True)
        raise RuntimeError("Could not reach AI service.") from exc

    try:
        choice = body["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        logger.error("Unexpected LLM response shape.", extra={"body": str(body)[:500]}, exc_info=True)
        raise ValueError("Malformed model response") from exc

    if not choice or not str(choice).strip():
        raise ValueError("Empty model response")
    try:
        return _parse_json_response(str(choice))
    except json.JSONDecodeError as exc:
        logger.error("LLM returned invalid JSON.", extra={"raw": str(choice)[:500]}, exc_info=True)
        raise ValueError("Model returned invalid JSON") from exc


def _build_profile_context(*, profile: Profile, user: User | None) -> dict[str, Any]:
    goal = profile.goal
    goal_type = goal.type if goal is not None else "general_wellness"
    target_weight = goal.target_weight_kg if goal is not None else None
    target_months = goal.target_months if goal is not None else None

    return {
        "display_name": profile.name,
        "user_name": user.name if user is not None else None,
        "gender": "not_specified",
        "age": profile.age,
        "height_cm": profile.height_cm,
        "weight_kg": profile.weight_kg,
        "bmi": profile.bmi,
        "goal_type": goal_type,
        "target_weight_kg": target_weight,
        "target_months": target_months,
        "country": profile.country,
        "region": profile.region,
        "is_non_veg": profile.is_non_veg,
        "food_likes": list(profile.food_likes),
        "food_dislikes": list(profile.food_dislikes),
        "allergies": list(profile.allergies),
        "creatine_info": profile.creatine_info,
        "protein_info": profile.protein_info,
        "profession_activity": profile.profession,
        "does_gym": profile.does_gym,
    }


def _meal_user_prompt(ctx: dict[str, Any]) -> str:
    diet = "Non-vegetarian" if ctx["is_non_veg"] else "Vegetarian"
    return f"""Create a 7-day meal plan for this profile:
- Age: {ctx["age"]}, Gender: {ctx["gender"]}, Weight: {ctx["weight_kg"]}kg, Height: {ctx["height_cm"]}cm
- Goal: {ctx["goal_type"]}
- Target: {ctx["target_weight_kg"]}kg in {ctx["target_months"]} months (use nulls as unknown if not applicable)
- Country: {ctx["country"]}, Region: {ctx["region"]}
- Diet: {diet}
- Likes: {ctx["food_likes"]}
- Dislikes: {ctx["food_dislikes"]}
- Allergies: {ctx["allergies"]}
- Uses Creatine: {ctx["creatine_info"]}
- Uses Protein Powder: {ctx["protein_info"]}
- Daily activity: {ctx["profession_activity"]}
- Does gym: {ctx["does_gym"]}

Rules:
1. Use locally affordable food items available in {ctx["country"]}
2. Specify grams for every item
3. Mark each item state as "cooked" or "uncooked"
4. Include pre-workout meal on gym days
5. Total macros must align with goal

Return ONLY this JSON structure:
{{
  "daily_targets": {{
    "calories": <int>,
    "protein_g": <int>,
    "carbs_g": <int>,
    "fats_g": <int>
  }},
  "days": [
    {{
      "day": "Monday",
      "is_gym_day": true,
      "meals": [
        {{
          "meal": "Breakfast",
          "time": "8:00 AM",
          "items": [
            {{ "name": "Oats", "grams": 80, "state": "uncooked", "calories": 300, "protein_g": 10, "carbs_g": 54, "fats_g": 6 }}
          ],
          "meal_totals": {{ "calories": 400, "protein_g": 25, "carbs_g": 60, "fats_g": 8 }}
        }}
      ],
      "day_totals": {{ "calories": 2100, "protein_g": 160, "carbs_g": 220, "fats_g": 60 }}
    }}
  ]
}}

You MUST return exactly 7 entries in "days" (one full week, Monday through Sunday or any 7 consecutive labels)."""


def _gym_user_prompt(ctx: dict[str, Any]) -> str:
    experience = "Already trains" if ctx["does_gym"] else "Beginner"
    return f"""Create a 7-day gym schedule for:
- Goal: {ctx["goal_type"]}
- Experience: {experience}
- Age: {ctx["age"]}, Weight: {ctx["weight_kg"]}kg

Rules:
1. Include rest days (at least 1-2 per week)
2. Specify exact sets, reps, rest time for every exercise
3. Progressive overload principle
4. Beginner-friendly if experience is Beginner

Return ONLY this JSON:
{{
  "days": [
    {{
      "day": "Monday",
      "is_rest_day": false,
      "focus": "Chest + Triceps",
      "exercises": [
        {{
          "name": "Barbell Bench Press",
          "sets": 4,
          "reps": "8-10",
          "rest_seconds": 90,
          "notes": "Keep elbows at 45 degrees"
        }}
      ]
    }}
  ]
}}

You MUST return exactly 7 entries in "days"."""


def validate_meal_plan_json(data: dict[str, Any]) -> None:
    if "daily_targets" not in data or "days" not in data:
        raise ValueError("Meal plan JSON must include daily_targets and days.")
    dt = data["daily_targets"]
    for key in ("calories", "protein_g", "carbs_g", "fats_g"):
        if key not in dt:
            raise ValueError(f"meal plan daily_targets missing {key}")
    days = data["days"]
    if not isinstance(days, list) or len(days) != 7:
        raise ValueError("meal plan must include exactly 7 days")


def validate_gym_schedule_json(data: dict[str, Any]) -> None:
    if "days" not in data:
        raise ValueError("Gym schedule JSON must include days.")
    days = data["days"]
    if not isinstance(days, list) or len(days) != 7:
        raise ValueError("gym schedule must include exactly 7 days")


def generate_meal_plan_json(*, profile: Profile, user: User | None) -> dict[str, Any]:
    """Call LLM and return validated meal plan dict (PRD 6.2)."""

    ctx = _build_profile_context(profile=profile, user=user)
    user_prompt = _meal_user_prompt(ctx)
    logger.info("Requesting meal plan from LLM.", extra={"profile_id": str(profile.id)})
    data = _chat_json(system=MEAL_SYSTEM, user=user_prompt)
    validate_meal_plan_json(data)
    return data


def generate_gym_schedule_json(*, profile: Profile, user: User | None) -> dict[str, Any]:
    """Call LLM and return validated gym schedule dict (PRD 6.3)."""

    ctx = _build_profile_context(profile=profile, user=user)
    user_prompt = _gym_user_prompt(ctx)
    logger.info("Requesting gym schedule from LLM.", extra={"profile_id": str(profile.id)})
    data = _chat_json(system=GYM_SYSTEM, user=user_prompt)
    validate_gym_schedule_json(data)
    return data


MACRO_SYSTEM = """You are a nutrition database expert. Calculate macros for the given food items.
Respond ONLY with valid JSON. No extra text."""


def _macro_user_prompt(meal_title: str, items: list[dict[str, Any]]) -> str:
    lines = "\n".join(
        f"- {it.get('food_item', it.get('name', '?'))}: {it.get('grams', 0)}g" for it in items
    )
    return f"""Calculate macros for this meal. Assume standard nutrition values.

Meal: {meal_title}
Items:
{lines}

Return ONLY this JSON:
{{
  "items": [
    {{
      "food_item": "Chicken breast",
      "grams": 150,
      "calories": 248,
      "protein_g": 46.5,
      "carbs_g": 0,
      "fats_g": 5.4
    }}
  ],
  "meal_totals": {{
    "calories": 248,
    "protein_g": 46.5,
    "carbs_g": 0,
    "fats_g": 5.4
  }}
}}"""


def validate_macro_response(data: dict[str, Any]) -> None:
    if "items" not in data or "meal_totals" not in data:
        raise ValueError("macro response must include items and meal_totals")
    items = data["items"]
    if not isinstance(items, list) or len(items) < 1:
        raise ValueError("macro items must be a non-empty list")
    mt = data["meal_totals"]
    for k in ("calories", "protein_g", "carbs_g", "fats_g"):
        if k not in mt:
            raise ValueError(f"meal_totals missing {k}")


def calculate_meal_macros_json(*, meal_title: str, items: list[dict[str, Any]]) -> dict[str, Any]:
    """PRD §6.4 — macro calculation for a single meal."""

    user_prompt = _macro_user_prompt(meal_title, items)
    logger.info("Requesting meal macro calculation from LLM.")
    data = _chat_json(system=MACRO_SYSTEM, user=user_prompt)
    validate_macro_response(data)
    return data


WEEKLY_ANALYSIS_SYSTEM = """You are a fitness coach. Given a week of logged nutrition summaries, respond with ONLY valid JSON."""


def weekly_analysis_json(*, profile_name: str, days_summary: list[dict[str, Any]]) -> dict[str, Any]:
    """Short AI commentary on weekly adherence (Phase 9)."""

    user_prompt = f"""Profile: {profile_name}

Last days (newest last):
{json.dumps(days_summary, indent=2)}

Return ONLY JSON:
{{
  "headline": "one line summary",
  "adherence_score": <integer 0-100>,
  "bullets": ["insight1", "insight2", "insight3"]
}}"""
    data = _chat_json(system=WEEKLY_ANALYSIS_SYSTEM, user=user_prompt)
    if not isinstance(data.get("headline"), str):
        raise ValueError("invalid analysis headline")
    if not isinstance(data.get("bullets"), list):
        raise ValueError("invalid analysis bullets")
    return data
