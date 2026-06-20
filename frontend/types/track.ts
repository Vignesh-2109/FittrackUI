/** `GET /api/v1/track/.../daily` response (subset). */
export interface DailyBundle {
  log_date: string;
  daily_log_id: string | null;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fats_g: number;
  notes: string | null;
  meal_entries: MealEntryRow[];
  targets: MacroTargets | null;
  planned_workout: Record<string, unknown> | null;
  workout_log: Record<string, unknown> | null;
  weight_kg: number | null;
}

export interface MacroTargets {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
}

export interface MealEntryRow {
  id: string;
  meal_title: string;
  items: Array<Record<string, unknown>>;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fats_g: number | null;
  created_at: string;
}
