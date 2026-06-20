/** Active meal plan from `GET /api/v1/plans/{id}/meal`. */
export interface MealPlanPayload {
  id: string;
  profile_id: string;
  version: number;
  plan_data: Record<string, unknown>;
  daily_calories: number | null;
  daily_protein_g: number | null;
  daily_carbs_g: number | null;
  daily_fats_g: number | null;
}

/** Active gym schedule from `GET /api/v1/plans/{id}/gym`. */
export interface GymSchedulePayload {
  id: string;
  profile_id: string;
  version: number;
  schedule_data: Record<string, unknown>;
}
