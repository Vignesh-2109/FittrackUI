/** Mirrors backend `ProfileResponse`. */
export interface Profile {
  id: string;
  user_id: string;
  name: string;
  avatar_color: string | null;
  age: number;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  profession: string;
  country: string;
  region: string | null;
  drinks_alcohol: boolean;
  smokes: boolean;
  is_non_veg: boolean;
  does_gym: boolean;
  creatine_info: Record<string, unknown> | null;
  protein_info: Record<string, unknown> | null;
  food_likes: string[];
  food_dislikes: string[];
  allergies: string[];
  plan_status: string;
  plan_job_id: string | null;
  email_reminders_enabled: boolean;
  goal_type: string | null;
  created_at: string;
  updated_at: string;
}

export type GoalType = "weight_loss" | "weight_gain" | "muscle_gain" | "strength_training";

export interface GoalFeasibility {
  feasibility: "achievable" | "aggressive" | "not_recommended";
  reason: string;
  ideal_kg_per_month: number;
  ideal_total_kg: number;
  ideal_months: number;
  tips: string[];
}

export interface GoalSetResponse {
  id: string;
  profile_id: string;
  type: string;
  current_weight_kg: number;
  target_weight_kg: number | null;
  target_months: number | null;
  feasibility: GoalFeasibility;
}
