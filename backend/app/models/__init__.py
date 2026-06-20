"""ORM models package — import for mapper registration and Alembic metadata."""

from app.models.daily_log import DailyLog
from app.models.goal import Goal
from app.models.gym_schedule import GymSchedule
from app.models.meal_entry import MealEntry
from app.models.meal_plan import MealPlan
from app.models.profile import Profile
from app.models.user import User
from app.models.weight_log import WeightLog
from app.models.workout_log import WorkoutLog

__all__ = [
    "DailyLog",
    "Goal",
    "GymSchedule",
    "MealEntry",
    "MealPlan",
    "Profile",
    "User",
    "WeightLog",
    "WorkoutLog",
]
