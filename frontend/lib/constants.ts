/** Must match `PROFESSION_ACTIVITY_VALUES` in backend `app/schemas/profile.py`. */
export const PROFESSION_OPTIONS = [
  "Sedentary desk job",
  "Light activity",
  "Moderate activity",
  "Very active",
  "Athlete",
] as const;

export type ProfessionOption = (typeof PROFESSION_OPTIONS)[number];
