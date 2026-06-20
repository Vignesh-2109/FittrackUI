import type { ReactElement } from "react";
import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, ShieldCheck } from "lucide-react";

import { fetchBackendHealth } from "@/lib/api";
import { Card } from "@/components/ui/Card";
import { Alert } from "@/components/ui/Alert";

export default async function Home(): Promise<ReactElement> {
  const health = await fetchBackendHealth();

  return (
    <main className="mesh-bg relative min-h-screen text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(9,9,11,0)_0%,#09090b_70%)]" aria-hidden />
      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-6 pb-16 pt-12 md:flex-row md:items-center md:justify-between md:px-10 md:pt-0">
        <div className="max-w-xl space-y-8 md:pr-8">
          <div className="flex items-center gap-3">
            <Image
              src="/fittrack-mark.svg"
              alt=""
              width={44}
              height={44}
              priority
              className="drop-shadow-[0_0_20px_rgba(46,230,168,0.35)]"
            />
            <span className="text-sm font-semibold uppercase tracking-[0.25em] text-zinc-500">FitTrack</span>
          </div>
          <div className="space-y-4">
            <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-5xl">
              Train, eat, and recover — <span className="text-accent">in one calm place.</span>
            </h1>
            <p className="text-lg leading-relaxed text-zinc-400">
              Log meals with AI-assisted macros, follow your plans, and watch trends without spreadsheet fatigue.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            <li className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
              <Activity className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
              <div>
                <p className="text-sm font-medium text-white">Daily logging</p>
                <p className="mt-0.5 text-xs text-zinc-500">Food, workouts, and weight in one flow.</p>
              </div>
            </li>
            <li className="flex gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" aria-hidden />
              <div>
                <p className="text-sm font-medium text-white">Your account</p>
                <p className="mt-0.5 text-xs text-zinc-500">Secure email & password sign-in.</p>
              </div>
            </li>
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-glow transition hover:brightness-110"
            >
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[48px] items-center rounded-xl border border-white/[0.12] bg-white/[0.04] px-6 py-3 text-sm font-medium text-zinc-100 transition hover:border-accent/40 hover:bg-white/[0.07]"
            >
              Create account
            </Link>
            <Link href="/profiles" className="inline-flex min-h-[48px] items-center px-2 text-sm text-accent hover:underline">
              Open app →
            </Link>
          </div>
        </div>

        <div className="mt-12 w-full max-w-md md:mt-0">
          <Card className="border-white/[0.08]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">System status</p>
            <p className="mt-3 text-sm text-zinc-400">Backend API health check</p>
            <div className="mt-4">
              {health.ok ? (
                <Alert variant="success" title="All good">
                  API is reachable (status: {health.data.status}). You can sign in and load your profiles.
                </Alert>
              ) : (
                <Alert variant="error" title="API not reachable">
                  {health.message}. Start Postgres & the API from the repo README, then refresh this page.
                </Alert>
              )}
            </div>
          </Card>
        </div>
      </div>
    </main>
  );
}
