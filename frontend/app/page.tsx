import type { ReactElement } from "react";

import { fetchBackendHealth } from "@/lib/api";

export default async function Home(): Promise<ReactElement> {
  const health = await fetchBackendHealth();

  return (
    <main className="min-h-screen bg-[#0D0D0D] text-white flex flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-semibold tracking-tight">FitTrack AI</h1>
      <p className="text-sm text-neutral-400 text-center max-w-md">
        Phase 0 scaffold: Next.js frontend and FastAPI backend. Ensure{" "}
        <code className="text-[#00FF87]">docker compose up</code>, backend{" "}
        <code className="text-[#00FF87]">uvicorn</code>, and{" "}
        <code className="text-[#00FF87]">npm run dev</code> are running.
      </p>
      <div className="rounded-xl border border-[#2A2A2A] bg-[#1A1A1A] px-6 py-4 text-center">
        <p className="text-xs uppercase tracking-wide text-neutral-500 mb-2">
          Backend health
        </p>
        {health.ok ? (
          <p className="text-[#00FF87] font-medium">
            Connected — status: {health.data.status}
          </p>
        ) : (
          <p className="text-[#FF4D4D] text-sm max-w-sm">{health.message}</p>
        )}
      </div>
    </main>
  );
}
