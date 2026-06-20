"use client";

import type { ReactElement } from "react";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { CalendarDays, Dumbbell, Plus, Scale, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";

import { AddMealModal } from "@/components/track/AddMealModal";
import { MacroProgressBars } from "@/components/track/MacroProgressBars";
import { ProfileShell } from "@/components/layout/ProfileShell";
import { TrackPageSkeleton } from "@/components/skeletons/TrackPageSkeleton";
import { TrackSessionSkeleton } from "@/components/skeletons/TrackSessionSkeleton";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { fetchDailyBundle, postWeightLog, postWorkoutLog } from "@/lib/api";
import { fieldInputClass, fieldLabelClass } from "@/lib/field-styles";
import { cn } from "@/lib/cn";
import type { DailyBundle } from "@/types/track";

type ExRow = Record<string, unknown>;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function initExercises(daily: DailyBundle): ExRow[] {
  const existing = daily.workout_log?.exercises;
  if (Array.isArray(existing) && existing.length) {
    return existing as ExRow[];
  }
  const plan = daily.planned_workout?.exercises;
  if (Array.isArray(plan)) {
    return plan.map((ex: Record<string, unknown>) => ({
      name: ex.name,
      planned_sets: ex.sets,
      planned_reps: String(ex.reps ?? ""),
      actual_sets: ex.sets,
      actual_reps: String(ex.reps ?? ""),
      rest_seconds: ex.rest_seconds,
      weight_kg: 0,
      done: false,
      notes: ex.notes ?? "",
    }));
  }
  return [];
}

export default function TrackPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const profileId = params.profileId as string;
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [logDate, setLogDate] = useState(todayIso);
  const [daily, setDaily] = useState<DailyBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [savingWeight, setSavingWeight] = useState(false);
  const [exercises, setExercises] = useState<ExRow[]>([]);
  const [savingWo, setSavingWo] = useState(false);
  const [tab, setTab] = useState<"food" | "workout">("food");
  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setFetching(true);
    setLoadError(null);
    try {
      const d = await fetchDailyBundle(token, profileId, logDate);
      setDaily(d);
      setWeightInput(d.weight_kg != null ? String(d.weight_kg) : "");
      setExercises(initExercises(d));
    } catch (e) {
      setDaily(null);
      const msg = e instanceof Error ? e.message : "Failed to load this day.";
      setLoadError(msg);
    } finally {
      setFetching(false);
    }
  }, [token, profileId, logDate]);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated" || !token) return;
    void load();
  }, [status, token, load]);

  async function saveWeight(): Promise<void> {
    if (!token) return;
    const w = Number.parseFloat(weightInput);
    if (!Number.isFinite(w)) {
      toast.message("Enter a valid weight", { description: "Use a number in kilograms." });
      return;
    }
    setSavingWeight(true);
    try {
      await postWeightLog(token, profileId, { log_date: logDate, weight_kg: w });
      await load();
      toast.success("Weight saved", { description: `${w} kg on ${logDate}.` });
    } catch (e) {
      toast.error("Weight not saved", { description: e instanceof Error ? e.message : "Try again." });
    } finally {
      setSavingWeight(false);
    }
  }

  async function saveWorkout(): Promise<void> {
    if (!token) return;
    setSavingWo(true);
    try {
      const label =
        typeof daily?.planned_workout?.focus === "string" ? (daily.planned_workout.focus as string) : null;
      await postWorkoutLog(token, profileId, {
        log_date: logDate,
        day_label: label,
        exercises,
        notes: null,
      });
      await load();
      toast.success("Workout saved", { description: "Logged for this date." });
    } catch (e) {
      toast.error("Workout not saved", { description: e instanceof Error ? e.message : "Try again." });
    } finally {
      setSavingWo(false);
    }
  }

  function updateEx(i: number, patch: Partial<ExRow>): void {
    setExercises((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], ...patch };
      return next;
    });
  }

  if (status === "loading" || status === "unauthenticated") {
    return <TrackSessionSkeleton />;
  }

  if (!token) {
    return (
      <main className="p-6 md:p-10">
        <Alert variant="info" title="Session required">
          Sign in to log meals and workouts.
        </Alert>
      </main>
    );
  }

  const showSkeleton = fetching && !daily && !loadError;

  return (
    <ProfileShell
      profileId={profileId}
      pageTitle="Daily log"
      pageDescription="Choose a date, save weight, log meals (AI macros), and record your workout."
    >
      <Card className="space-y-4">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <span className={fieldLabelClass}>Log date</span>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden />
              <input
                type="date"
                className={cn(fieldInputClass, "pl-10")}
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                aria-label="Log date"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <Input
              label="Weight (kg)"
              name="weight"
              type="number"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-36"
            />
            <Button
              type="button"
              label={savingWeight ? "Saving…" : "Save weight"}
              variant="secondary"
              icon={<Scale className="h-4 w-4" aria-hidden />}
              onClick={() => void saveWeight()}
              isLoading={savingWeight}
            />
          </div>
        </div>
      </Card>

      {loadError && !daily ? (
        <Alert variant="error" title="We could not load this day">
          {loadError}
        </Alert>
      ) : null}

      {showSkeleton ? (
        <div className="py-4">
          <TrackPageSkeleton />
        </div>
      ) : null}

      {daily && !showSkeleton ? (
        <>
          <MacroProgressBars
            totals={{
              total_calories: daily.total_calories,
              total_protein_g: daily.total_protein_g,
              total_carbs_g: daily.total_carbs_g,
              total_fats_g: daily.total_fats_g,
            }}
            targets={daily.targets}
          />

          <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-ink-card/80 p-1">
            <button
              type="button"
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition",
                tab === "food" ? "bg-accent text-accent-foreground shadow-glow" : "text-zinc-400 hover:text-white",
              )}
              onClick={() => setTab("food")}
            >
              <UtensilsCrossed className="h-4 w-4" aria-hidden />
              Food log
            </button>
            <button
              type="button"
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition",
                tab === "workout" ? "bg-accent text-accent-foreground shadow-glow" : "text-zinc-400 hover:text-white",
              )}
              onClick={() => setTab("workout")}
            >
              <Dumbbell className="h-4 w-4" aria-hidden />
              Workout
            </button>
          </div>

          {tab === "food" ? (
            <Card className="space-y-4">
              <div className="flex justify-end">
                <Button type="button" label="Add meal" icon={<Plus className="h-4 w-4" aria-hidden />} onClick={() => setModalOpen(true)} />
              </div>
              {daily.meal_entries.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/10 bg-white/[0.02] py-10 text-center text-sm text-zinc-500">
                  No meals yet. Add one — we will estimate macros with AI.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
                  <table className="min-w-[560px] w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-xs uppercase tracking-wide text-zinc-500">
                        <th className="p-3">Meal</th>
                        <th className="p-3">kcal</th>
                        <th className="p-3">P / C / F</th>
                      </tr>
                    </thead>
                    <tbody>
                      {daily.meal_entries.map((m) => (
                        <tr key={m.id} className="border-b border-white/[0.04]">
                          <td className="p-3 align-top text-white">
                            <details className="group">
                              <summary className="cursor-pointer list-none font-medium text-accent marker:hidden [&::-webkit-details-marker]:hidden">
                                <span className="underline decoration-accent/40 decoration-1 underline-offset-2 group-open:decoration-accent">
                                  {m.meal_title}
                                </span>
                              </summary>
                              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-zinc-400">
                                {m.items.map((it, j) => (
                                  <li key={j}>
                                    {(it.food_item as string) ?? (it.name as string)} — {String(it.grams)}g
                                  </li>
                                ))}
                              </ul>
                            </details>
                          </td>
                          <td className="p-3 text-zinc-300">{m.calories != null ? Math.round(m.calories) : "—"}</td>
                          <td className="p-3 text-xs text-zinc-400">
                            {m.protein_g != null ? `${m.protein_g.toFixed(0)}g` : "—"} /{" "}
                            {m.carbs_g != null ? `${m.carbs_g.toFixed(0)}g` : "—"} /{" "}
                            {m.fats_g != null ? `${m.fats_g.toFixed(0)}g` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ) : (
            <Card className="space-y-4">
              <p className="text-sm text-zinc-400">
                Planned session:{" "}
                <span className="font-medium text-white">
                  {typeof daily.planned_workout?.focus === "string" ? (daily.planned_workout.focus as string) : "—"}
                </span>
              </p>
              <div className="overflow-x-auto">
                <table className="min-w-[640px] w-full border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-xs uppercase tracking-wide text-zinc-500">
                      <th className="p-2">Exercise</th>
                      <th className="p-2">Planned</th>
                      <th className="p-2">Sets</th>
                      <th className="p-2">Reps</th>
                      <th className="p-2">kg</th>
                      <th className="p-2">Done</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exercises.map((ex, i) => (
                      <tr key={i} className="border-b border-white/[0.04]">
                        <td className="p-2 text-white">{String(ex.name ?? "")}</td>
                        <td className="p-2 text-zinc-500">
                          {String(ex.planned_sets ?? "")}×{String(ex.planned_reps ?? "")}
                        </td>
                        <td className="p-2">
                          <input
                            className={cn(fieldInputClass, "w-16 py-1.5")}
                            type="number"
                            value={String(ex.actual_sets ?? "")}
                            onChange={(e) => updateEx(i, { actual_sets: Number.parseInt(e.target.value, 10) || 0 })}
                          />
                        </td>
                        <td className="p-2">
                          <input
                            className={cn(fieldInputClass, "w-20 py-1.5")}
                            value={String(ex.actual_reps ?? "")}
                            onChange={(e) => updateEx(i, { actual_reps: e.target.value })}
                          />
                        </td>
                        <td className="p-2">
                          <input
                            className={cn(fieldInputClass, "w-16 py-1.5")}
                            type="number"
                            step="0.5"
                            value={String(ex.weight_kg ?? "")}
                            onChange={(e) => updateEx(i, { weight_kg: Number.parseFloat(e.target.value) || 0 })}
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="checkbox"
                            checked={Boolean(ex.done)}
                            onChange={(e) => updateEx(i, { done: e.target.checked })}
                            className="h-4 w-4 rounded border-white/20 bg-ink text-accent focus:ring-accent"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Button
                type="button"
                label={savingWo ? "Saving…" : "Save workout"}
                onClick={() => void saveWorkout()}
                isLoading={savingWo}
                icon={<Dumbbell className="h-4 w-4" aria-hidden />}
              />
            </Card>
          )}
        </>
      ) : null}

      <AddMealModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        accessToken={token}
        profileId={profileId}
        logDate={logDate}
        onSaved={load}
      />
    </ProfileShell>
  );
}
