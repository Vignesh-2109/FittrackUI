"use client";

import type { ReactElement } from "react";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { BarChart3, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ProfileShell } from "@/components/layout/ProfileShell";
import { StatsPageSkeleton } from "@/components/skeletons/StatsPageSkeleton";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchMonthlyStats, fetchWeeklyStats, postAiWeeklyAnalysis } from "@/lib/api";

type DayPt = {
  log_date: string;
  total_calories: number;
  total_protein_g: number;
  weight_kg: number | null;
};

type WeekPt = {
  label: string;
  start: string;
  end: string;
  avg_calories: number;
  total_protein_g: number;
  days_logged: number;
};

export default function StatsPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const profileId = params.profileId as string;
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [weekly, setWeekly] = useState<{ days: DayPt[] } | null>(null);
  const [monthly, setMonthly] = useState<{ days: DayPt[]; weeks: WeekPt[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{ headline: string; adherence_score?: number; bullets: string[] } | null>(
    null,
  );
  const [aiBusy, setAiBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [w, m] = await Promise.all([fetchWeeklyStats(token, profileId), fetchMonthlyStats(token, profileId)]);
      setWeekly({ days: w.days as DayPt[] });
      setMonthly({ days: m.days as DayPt[], weeks: m.weeks as WeekPt[] });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load stats.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [token, profileId]);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated" && token) void load();
  }, [status, token, load]);

  async function runAi(): Promise<void> {
    if (!token) return;
    setAiBusy(true);
    setAiResult(null);
    setError(null);
    try {
      const r = await postAiWeeklyAnalysis(token, profileId);
      setAiResult(r);
      toast.success("Analysis ready", { description: r.headline });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "AI analysis failed.";
      setError(msg);
      toast.error("AI analysis failed", { description: msg });
    } finally {
      setAiBusy(false);
    }
  }

  const chartData =
    weekly?.days.map((d) => ({
      day: d.log_date.slice(5),
      calories: d.total_calories,
      weight: d.weight_kg,
    })) ?? [];

  if (status === "loading" || status === "unauthenticated") {
    return <StatsPageSkeleton />;
  }

  if (!token) {
    return (
      <main className="p-6 md:p-10">
        <Alert variant="info" title="Session required">
          Sign in to view statistics.
        </Alert>
      </main>
    );
  }

  const showSkeleton = loading && !weekly && !error;

  return (
    <ProfileShell
      profileId={profileId}
      pageTitle="Statistics"
      pageDescription="Seven-day calories and weight, monthly rollups, and optional AI commentary on your adherence."
    >
      <div className="flex justify-end">
        <Button
          type="button"
          label={aiBusy ? "Analyzing…" : "Run AI analysis"}
          icon={<Sparkles className="h-4 w-4" aria-hidden />}
          onClick={() => void runAi()}
          isLoading={aiBusy}
        />
      </div>

      {error && !weekly ? (
        <Alert variant="error" title="Could not load charts">
          {error}
        </Alert>
      ) : null}

      {showSkeleton ? (
        <div className="py-2">
          <StatsPageSkeleton />
        </div>
      ) : null}

      {aiResult ? (
        <Card className="border-accent/25 bg-accent/5">
          <p className="text-sm font-semibold text-accent">{aiResult.headline}</p>
          {aiResult.adherence_score != null ? (
            <p className="mt-1 text-xs text-zinc-400">Adherence score: {aiResult.adherence_score}</p>
          ) : null}
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-300">
            {aiResult.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      {weekly && !showSkeleton ? (
        <>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <BarChart3 className="h-5 w-5 text-accent" aria-hidden />
              Last 7 days · calories
            </h2>
            <Card className="p-3 sm:p-4">
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="day" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        background: "#12121a",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                      }}
                    />
                    <Bar dataKey="calories" fill="#2ee6a8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">Last 7 days · weight (kg)</h2>
            <Card className="p-3 sm:p-4">
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="day" stroke="#71717a" fontSize={12} />
                    <YAxis stroke="#71717a" fontSize={12} domain={["auto", "auto"]} />
                    <Tooltip
                      contentStyle={{
                        background: "#12121a",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                      }}
                    />
                    <Line type="monotone" dataKey="weight" stroke="#38bdf8" strokeWidth={2} dot connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-white">Monthly · week buckets</h2>
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="min-w-[520px] w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs uppercase tracking-wide text-zinc-500">
                      <th className="p-3">Week</th>
                      <th className="p-3">Range</th>
                      <th className="p-3">Avg kcal</th>
                      <th className="p-3">Protein (g)</th>
                      <th className="p-3">Days logged</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(monthly?.weeks ?? []).map((w) => (
                      <tr key={w.label} className="border-b border-white/[0.04]">
                        <td className="p-3 font-medium text-white">{w.label}</td>
                        <td className="p-3 text-xs text-zinc-500">
                          {w.start} → {w.end}
                        </td>
                        <td className="p-3 text-zinc-300">{w.avg_calories}</td>
                        <td className="p-3 text-zinc-300">{w.total_protein_g}</td>
                        <td className="p-3 text-zinc-300">{w.days_logged}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>
        </>
      ) : null}
    </ProfileShell>
  );
}
