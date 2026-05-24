import type { HealthResponse } from "@/types";

const trimTrailingSlash = (url: string): string => url.replace(/\/+$/, "");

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
