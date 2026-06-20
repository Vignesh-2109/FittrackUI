"use client";

import type { ReactElement } from "react";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { GymScheduleTable } from "@/components/plans/GymScheduleTable";
import { MealPlanTable } from "@/components/plans/MealPlanTable";
import { ProfileShell } from "@/components/layout/ProfileShell";
import { StopPlanGenerationButton } from "@/components/profiles/StopPlanGenerationButton";
import { PlansPageSkeleton } from "@/components/skeletons/PlansPageSkeleton";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  fetchGymPlan,
  fetchMealPlan,
  fetchPlanStatus,
  patchGymPlan,
  patchMealPlan,
  requestPlanGeneration,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import type { GymSchedulePayload, MealPlanPayload } from "@/types/plan";

type Tab = "meal" | "gym";

const POLL_MS = 3000;

export default function PlanEditorPage(): ReactElement {
  const params = useParams();
  const router = useRouter();
  const profileId = params.profileId as string;
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [tab, setTab] = useState<Tab>("meal");
  const [meal, setMeal] = useState<MealPlanPayload | null>(null);
  const [gym, setGym] = useState<GymSchedulePayload | null>(null);
  const [planData, setPlanData] = useState<Record<string, unknown> | null>(null);
  const [scheduleData, setScheduleData] = useState<Record<string, unknown> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [regenBusy, setRegenBusy] = useState(false);
  const [planStatus, setPlanStatus] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    if (!token) return;
    setFetching(true);
    setLoadError(null);
    try {
      const [m, g] = await Promise.all([fetchMealPlan(token, profileId), fetchGymPlan(token, profileId)]);
      setMeal(m);
      setGym(g);
      setPlanData(m.plan_data as Record<string, unknown>);
      setScheduleData(g.schedule_data as Record<string, unknown>);
    } catch (e) {
      setMeal(null);
      setGym(null);
      setPlanData(null);
      setScheduleData(null);
      const msg = e instanceof Error ? e.message : "Could not load plans.";
      setLoadError(msg);
    } finally {
      setFetching(false);
    }
  }, [token, profileId]);

  useEffect(() => {
    if (status !== "authenticated" || !token) return;
    void loadPlans();
  }, [status, token, profileId, loadPlans]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const s = await fetchPlanStatus(token, profileId);
        if (!cancelled) setPlanStatus(s.status);
      } catch {
        if (!cancelled) setPlanStatus(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, profileId, meal?.version, gym?.version]);

  useEffect(() => {
    if (!token || planStatus !== "generating") return undefined;
    let cancelled = false;
    const tick = async () => {
      try {
        const s = await fetchPlanStatus(token, profileId);
        if (cancelled) return;
        setPlanStatus(s.status);
        if (s.status === "ready") {
          setRegenBusy(false);
          await loadPlans();
          toast.success("Plan ready", { description: "Latest meal and gym data loaded." });
        }
        if (s.status === "failed") {
          setRegenBusy(false);
          toast.error("Generation failed", { description: "Check the worker and SambaNova keys in the backend." });
        }
      } catch {
        /* ignore transient poll errors */
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [token, profileId, planStatus, loadPlans]);

  async function onSave(): Promise<void> {
    if (!token || !planData || !scheduleData) return;
    setSaving(true);
    try {
      const [m2, g2] = await Promise.all([
        patchMealPlan(token, profileId, planData),
        patchGymPlan(token, profileId, scheduleData),
      ]);
      setMeal(m2);
      setGym(g2);
      setPlanData(m2.plan_data as Record<string, unknown>);
      setScheduleData(g2.schedule_data as Record<string, unknown>);
      toast.success("Changes saved", { description: "Meal and gym plans updated on the server." });
    } catch (e) {
      toast.error("Save failed", { description: e instanceof Error ? e.message : "Try again." });
    } finally {
      setSaving(false);
    }
  }

  async function onRegenerate(): Promise<void> {
    if (!token) return;
    setRegenBusy(true);
    try {
      await requestPlanGeneration(token, profileId);
      setPlanStatus("generating");
      toast.message("Regeneration queued", { description: "We will refresh this page when the worker finishes." });
    } catch (e) {
      setRegenBusy(false);
      toast.error("Could not queue job", { description: e instanceof Error ? e.message : "Is Redis running?" });
    }
  }

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  if (status === "loading" || status === "unauthenticated") {
    return <PlansPageSkeleton />;
  }

  if (status !== "authenticated" || !token) {
    return <PlansPageSkeleton />;
  }

  const showSkeleton = fetching && !planData && !loadError;

  const planDesc =
    meal && gym
      ? `Meal plan v${meal.version} · Gym v${gym.version}${planStatus ? ` · ${planStatus}` : ""}`
      : "Generate a plan from the AI plan tab, then edit rows here.";

  return (
    <ProfileShell profileId={profileId} pageTitle="Meal & gym plans" pageDescription={planDesc}>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {planStatus === "generating" ? (
          <StopPlanGenerationButton
            profileId={profileId}
            onStopped={(status) => {
              setPlanStatus(status);
              setRegenBusy(false);
            }}
          />
        ) : null}
        <Button
          type="button"
          variant="secondary"
          label={regenBusy ? "Regenerating…" : "Regenerate with AI"}
          icon={<RefreshCw className="h-4 w-4" aria-hidden />}
          onClick={() => void onRegenerate()}
          disabled={regenBusy || planStatus === "generating"}
          isLoading={regenBusy}
        />
      </div>

      {planStatus === "generating" ? (
        <Alert variant="info" title="Generation in progress">
          Your meal and gym plan is being built. This can take a minute. Use Stop generation to cancel and try again.
        </Alert>
      ) : null}

      {loadError ? (
        <Alert variant="error" title="No plans to show yet">
          {loadError}
          <span className="mt-2 block text-zinc-400">
            Finish onboarding and queue plan generation, or start the Celery worker if status stays on{" "}
            <code className="text-white">generating</code>.
          </span>
        </Alert>
      ) : null}

      {showSkeleton ? (
        <div className="py-2">
          <PlansPageSkeleton />
        </div>
      ) : null}

      {planData && scheduleData && !showSkeleton ? (
        <>
          <div className="flex gap-1 rounded-xl border border-white/[0.08] bg-ink-card/80 p-1">
            <button
              type="button"
              className={cn(
                "flex-1 rounded-lg px-4 py-2.5 text-sm font-medium transition",
                tab === "meal" ? "bg-accent text-accent-foreground shadow-glow" : "text-zinc-400 hover:text-white",
              )}
              onClick={() => setTab("meal")}
            >
              Meal plan
            </button>
            <button
              type="button"
              className={cn(
                "flex-1 rounded-lg px-4 py-2.5 text-sm font-medium transition",
                tab === "gym" ? "bg-accent text-accent-foreground shadow-glow" : "text-zinc-400 hover:text-white",
              )}
              onClick={() => setTab("gym")}
            >
              Gym schedule
            </button>
          </div>

          <Card className="overflow-hidden">
            {tab === "meal" ? (
              <MealPlanTable planData={planData} onPlanDataChange={setPlanData} />
            ) : (
              <GymScheduleTable scheduleData={scheduleData} onScheduleDataChange={setScheduleData} />
            )}
          </Card>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" label={saving ? "Saving…" : "Save changes"} onClick={() => void onSave()} isLoading={saving} />
          </div>
        </>
      ) : null}
    </ProfileShell>
  );
}
