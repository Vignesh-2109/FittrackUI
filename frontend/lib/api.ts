import type { HealthResponse } from "@/types";
import type { DailyBundle } from "@/types/track";
import type { GymSchedulePayload, MealPlanPayload } from "@/types/plan";
import type { GoalSetResponse, Profile } from "@/types/profile";

export type MealEntryRow = DailyBundle["meal_entries"][number];

const trimTrailingSlash = (url: string): string => url.replace(/\/+$/, "");

function formatDetail(detail: unknown): string | null {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (typeof item === "object" && item !== null && "msg" in item) {
          return String((item as { msg: unknown }).msg);
        }
        return typeof item === "string" ? item : JSON.stringify(item);
      })
      .filter(Boolean);
    if (parts.length) return parts.join(" · ");
  }
  return null;
}

async function readErrorDetail(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  if (body && typeof body === "object" && "detail" in body) {
    const msg = formatDetail((body as { detail: unknown }).detail);
    if (msg) return msg;
  }
  return `Something went wrong (HTTP ${response.status}). Try again in a moment.`;
}

function authHeaders(accessToken: string): HeadersInit {
  return {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };
}

/** Base URL for backend REST calls (throws if env missing). */
export function requirePublicApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Copy frontend/.env.local.example to frontend/.env.local.",
    );
  }
  return trimTrailingSlash(raw);
}

export type RegisterApiResult =
  | { ok: true }
  | { ok: false; message: string };

/** Register via backend (no session); caller should signIn("credentials") after success. */
export async function registerWithEmailPassword(input: {
  email: string;
  password: string;
  name?: string;
}): Promise<RegisterApiResult> {
  let baseUrl: string;
  try {
    baseUrl = requirePublicApiBaseUrl();
  } catch (e) {
    return {
      ok: false,
      message: e instanceof Error ? e.message : "Configuration error.",
    };
  }

  try {
    const response = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: input.email,
        password: input.password,
        name: input.name || undefined,
      }),
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const detail =
        body &&
        typeof body === "object" &&
        "detail" in body &&
        typeof (body as { detail: unknown }).detail === "string"
          ? (body as { detail: string }).detail
          : `Registration failed (HTTP ${response.status})`;
      return { ok: false, message: detail };
    }
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown network error.";
    return { ok: false, message };
  }
}

export type HealthFetchResult =
  | { ok: true; data: HealthResponse }
  | { ok: false; message: string };

/**
 * Calls the backend health endpoint using `NEXT_PUBLIC_API_URL`.
 * All future API wrappers should live in this module (see project Cursor rules).
 */
export async function fetchBackendHealth(): Promise<HealthFetchResult> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!baseUrl) {
    return {
      ok: false,
      message:
        "NEXT_PUBLIC_API_URL is not set. Copy frontend/.env.local.example to frontend/.env.local.",
    };
  }

  const url = `${trimTrailingSlash(baseUrl)}/health`;

  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      return {
        ok: false,
        message: `Backend returned HTTP ${response.status}`,
      };
    }

    const body: unknown = await response.json();
    if (
      typeof body === "object" &&
      body !== null &&
      "status" in body &&
      (body as { status: unknown }).status === "ok"
    ) {
      return { ok: true, data: { status: "ok" } };
    }

    return { ok: false, message: "Unexpected health response shape." };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown fetch error.";
    return { ok: false, message };
  }
}

/** Authenticated JSON GET — profile list. */
export async function fetchProfiles(accessToken: string): Promise<Profile[]> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<Profile[]>;
}

export async function fetchProfile(accessToken: string, profileId: string): Promise<Profile> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<Profile>;
}

export async function patchProfile(
  accessToken: string,
  profileId: string,
  body: Record<string, unknown>,
): Promise<Profile> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}`, {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<Profile>;
}

export async function postProfileEmailTest(
  accessToken: string,
  profileId: string,
): Promise<{ detail: string }> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}/email/test`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: "{}",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ detail: string }>;
}

export async function createProfile(
  accessToken: string,
  body: Record<string, unknown>,
): Promise<Profile> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<Profile>;
}

export async function saveGoal(
  accessToken: string,
  profileId: string,
  body: Record<string, unknown>,
): Promise<GoalSetResponse> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}/goal`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<GoalSetResponse>;
}

export async function saveFoodPreferences(
  accessToken: string,
  profileId: string,
  body: Record<string, unknown>,
): Promise<Profile> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}/food-preferences`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<Profile>;
}

export async function fetchPlanStatus(
  accessToken: string,
  profileId: string,
): Promise<{ status: string; job_id: string | null }> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}/plan-status`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ status: string; job_id: string | null }>;
}

export async function requestPlanGeneration(
  accessToken: string,
  profileId: string,
): Promise<{ job_id: string | null; detail: string }> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}/generate-plan`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: "{}",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ job_id: string | null; detail: string }>;
}

export async function cancelPlanGeneration(
  accessToken: string,
  profileId: string,
): Promise<{ status: string; job_id: string | null; detail: string }> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/profiles/${profileId}/cancel-plan`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: "{}",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ status: string; job_id: string | null; detail: string }>;
}

export async function fetchMealPlan(accessToken: string, profileId: string): Promise<MealPlanPayload> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/plans/${profileId}/meal`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<MealPlanPayload>;
}

export async function fetchGymPlan(accessToken: string, profileId: string): Promise<GymSchedulePayload> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/plans/${profileId}/gym`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<GymSchedulePayload>;
}

export async function patchMealPlan(
  accessToken: string,
  profileId: string,
  planData: Record<string, unknown>,
): Promise<MealPlanPayload> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/plans/${profileId}/meal`, {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ plan_data: planData }),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<MealPlanPayload>;
}

export async function patchGymPlan(
  accessToken: string,
  profileId: string,
  scheduleData: Record<string, unknown>,
): Promise<GymSchedulePayload> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/plans/${profileId}/gym`, {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify({ schedule_data: scheduleData }),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<GymSchedulePayload>;
}

export async function fetchDailyBundle(
  accessToken: string,
  profileId: string,
  dateIso: string,
): Promise<DailyBundle> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(
    `${baseUrl}/api/v1/track/${profileId}/daily?date=${encodeURIComponent(dateIso)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    },
  );
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<DailyBundle>;
}

export async function postMealEntry(
  accessToken: string,
  profileId: string,
  body: { log_date: string; meal_title: string; items: { food_item: string; grams: number }[] },
): Promise<{ meal_entry: MealEntryRow; daily: DailyBundle }> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/track/${profileId}/meal-entry`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ meal_entry: MealEntryRow; daily: DailyBundle }>;
}

export async function postWorkoutLog(
  accessToken: string,
  profileId: string,
  body: { log_date: string; day_label?: string | null; exercises: unknown[]; notes?: string | null },
): Promise<Record<string, unknown>> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/track/${profileId}/workout`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<Record<string, unknown>>;
}

export async function postWeightLog(
  accessToken: string,
  profileId: string,
  body: { log_date: string; weight_kg: number },
): Promise<Record<string, unknown>> {
  const baseUrl = requirePublicApiBaseUrl();
  const response = await fetch(`${baseUrl}/api/v1/track/${profileId}/weight`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<Record<string, unknown>>;
}

export async function fetchWeeklyStats(
  accessToken: string,
  profileId: string,
  endDate?: string,
): Promise<{ start: string; end: string; days: unknown[] }> {
  const baseUrl = requirePublicApiBaseUrl();
  const q = endDate ? `?end_date=${encodeURIComponent(endDate)}` : "";
  const response = await fetch(`${baseUrl}/api/v1/stats/${profileId}/weekly${q}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ start: string; end: string; days: unknown[] }>;
}

export async function fetchMonthlyStats(
  accessToken: string,
  profileId: string,
  endDate?: string,
): Promise<{ start: string; end: string; days: unknown[]; weeks: unknown[] }> {
  const baseUrl = requirePublicApiBaseUrl();
  const q = endDate ? `?end_date=${encodeURIComponent(endDate)}` : "";
  const response = await fetch(`${baseUrl}/api/v1/stats/${profileId}/monthly${q}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ start: string; end: string; days: unknown[]; weeks: unknown[] }>;
}

export async function postAiWeeklyAnalysis(
  accessToken: string,
  profileId: string,
  endDate?: string,
): Promise<{ headline: string; adherence_score?: number; bullets: string[] }> {
  const baseUrl = requirePublicApiBaseUrl();
  const q = endDate ? `?end_date=${encodeURIComponent(endDate)}` : "";
  const response = await fetch(`${baseUrl}/api/v1/stats/${profileId}/ai-analysis${q}`, {
    method: "POST",
    headers: authHeaders(accessToken),
    body: "{}",
  });
  if (!response.ok) {
    throw new Error(await readErrorDetail(response));
  }
  return response.json() as Promise<{ headline: string; adherence_score?: number; bullets: string[] }>;
}
