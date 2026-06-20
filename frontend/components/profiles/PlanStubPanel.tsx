"use client";

import type { ReactElement } from "react";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StopPlanGenerationButton } from "@/components/profiles/StopPlanGenerationButton";
import { fetchPlanStatus, requestPlanGeneration } from "@/lib/api";

const STORAGE_KEY = "fittrack_activeProfileId";
const POLL_MS = 3000;

export function PlanStubPanel({ profileId }: Readonly<{ profileId: string }>): ReactElement {
  const router = useRouter();
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [planStatus, setPlanStatus] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [stubMessage, setStubMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [loadingGen, setLoadingGen] = useState(false);

  const refreshStatus = useCallback(async () => {
    if (!token) return;
    const s = await fetchPlanStatus(token, profileId);
    setPlanStatus(s.status);
    setJobId(s.job_id ?? null);
  }, [token, profileId]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      setLoadingStatus(true);
      try {
        await refreshStatus();
      } catch {
        if (!cancelled) {
          setPlanStatus(null);
          setJobId(null);
        }
      } finally {
        if (!cancelled) setLoadingStatus(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, profileId, refreshStatus]);

  useEffect(() => {
    if (!token || planStatus !== "generating") {
      return undefined;
    }
    let cancelled = false;
    const tick = async () => {
      try {
        const s = await fetchPlanStatus(token, profileId);
        if (cancelled) return;
        setPlanStatus(s.status);
        setJobId(s.job_id ?? null);
        if (s.status === "ready") {
          try {
            localStorage.setItem(STORAGE_KEY, profileId);
          } catch {
            /* ignore */
          }
          toast.success("Plan is ready", { description: "Opening your dashboard…" });
          router.push(`/dashboard/${profileId}`);
        }
        if (s.status === "failed") {
          const msg = "Plan generation failed. Check API logs and SambaNova configuration.";
          setError(msg);
          toast.error("Generation failed", { description: msg });
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : "Status poll failed.";
          setError(msg);
        }
      }
    };
    void tick();
    const id = window.setInterval(() => void tick(), POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [token, profileId, planStatus, router]);

  async function onGenerate(): Promise<void> {
    setError(null);
    setStubMessage(null);
    if (!token) {
      toast.error("Not signed in");
      return;
    }
    setLoadingGen(true);
    try {
      const res = await requestPlanGeneration(token, profileId);
      setStubMessage(res.detail);
      if (res.job_id) {
        setJobId(res.job_id);
      }
      setPlanStatus("generating");
      toast.message("Job queued", { description: res.detail });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Request failed.";
      setError(msg);
      toast.error("Could not queue plan", { description: msg });
    } finally {
      setLoadingGen(false);
    }
  }

  function goDashboard(): void {
    try {
      localStorage.setItem(STORAGE_KEY, profileId);
    } catch {
      /* ignore quota / private mode */
    }
    router.push(`/dashboard/${profileId}`);
  }

  if (status === "loading") {
    return (
      <div className="flex items-center gap-2 text-sm text-zinc-500">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        Loading session…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-accent/20 bg-accent/5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Plan status</p>
        <p className="mt-2 text-2xl font-semibold text-accent">{loadingStatus ? "…" : planStatus ?? "unknown"}</p>
        {jobId ? (
          <p className="mt-2 text-xs text-zinc-500">
            Job id: <span className="font-mono text-zinc-400">{jobId}</span>
          </p>
        ) : null}
      </Card>

      <p className="text-sm leading-relaxed text-zinc-400">
        This queues a Celery worker that calls SambaNova and saves meal and gym data. Keep Redis, Postgres, and a worker
        running. This view polls every {POLL_MS / 1000}s while status is <code className="text-zinc-300">generating</code>{" "}
        and sends you to the dashboard when the plan is <code className="text-zinc-300">ready</code>.
      </p>

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          label={loadingGen ? "Requesting…" : "Queue plan generation"}
          icon={<Sparkles className="h-4 w-4" aria-hidden />}
          onClick={() => void onGenerate()}
          isLoading={loadingGen}
          disabled={planStatus === "generating"}
        />
        {planStatus === "generating" ? (
          <StopPlanGenerationButton
            profileId={profileId}
            onStopped={(status) => {
              setPlanStatus(status);
              setJobId(null);
              setStubMessage("Generation stopped. You can queue again when ready.");
            }}
          />
        ) : null}
      </div>

      {stubMessage ? <p className="text-sm text-zinc-300">{stubMessage}</p> : null}
      {error ? (
        <Alert variant="error" title="Action needed">
          {error}
        </Alert>
      ) : null}

      <Button type="button" variant="secondary" label="Go to dashboard" onClick={goDashboard} />
    </div>
  );
}
