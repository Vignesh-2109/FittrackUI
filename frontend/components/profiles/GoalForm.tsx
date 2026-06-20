"use client";

import type { FormEvent, ReactElement } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { saveGoal } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { GoalType } from "@/types/profile";

const GOAL_CARDS: { type: GoalType; title: string; blurb: string }[] = [
  { type: "weight_loss", title: "Lose weight", blurb: "Calorie deficit with strength training." },
  { type: "weight_gain", title: "Gain weight", blurb: "Controlled surplus and progressive overload." },
  { type: "muscle_gain", title: "Build muscle", blurb: "Hypertrophy-focused training and protein." },
  { type: "strength_training", title: "Get stronger", blurb: "Low-rep compounds and recovery." },
];

export function GoalForm({ profileId }: Readonly<{ profileId: string }>): ReactElement {
  const router = useRouter();
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [goalType, setGoalType] = useState<GoalType>("weight_loss");
  const [currentWeight, setCurrentWeight] = useState("80");
  const [targetWeight, setTargetWeight] = useState("72");
  const [targetMonths, setTargetMonths] = useState("4");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const needsWeightTargets = goalType === "weight_loss" || goalType === "weight_gain";

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError("Not signed in.");
      return;
    }
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        type: goalType,
        current_weight_kg: Number.parseFloat(currentWeight),
      };
      if (needsWeightTargets) {
        body.target_weight_kg = Number.parseFloat(targetWeight);
        body.target_months = Number.parseInt(targetMonths, 10);
      }
      await saveGoal(token, profileId, body);
      toast.success("Goal saved", { description: "Next: tell us what you like to eat." });
      router.push(`/onboarding/${profileId}/food`);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save goal.";
      setError(msg);
      toast.error("Goal not saved", { description: msg });
    } finally {
      setLoading(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Loading…
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2">
        {GOAL_CARDS.map((g) => (
          <button
            key={g.type}
            type="button"
            onClick={() => setGoalType(g.type)}
            className={cn(
              "rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
              goalType === g.type
                ? "border-accent/60 bg-accent/10 shadow-glow"
                : "border-white/[0.08] bg-white/[0.02] hover:border-white/20",
            )}
          >
            <p className="font-medium text-white">{g.title}</p>
            <p className="mt-1 text-xs text-neutral-400">{g.blurb}</p>
          </button>
        ))}
      </div>

      <Input
        label="Current weight (kg)"
        name="current_weight_kg"
        type="number"
        min={20}
        max={500}
        step={0.1}
        value={currentWeight}
        onChange={(e) => setCurrentWeight(e.target.value)}
        required
      />

      {needsWeightTargets ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Target weight (kg)"
            name="target_weight_kg"
            type="number"
            min={20}
            max={500}
            step={0.1}
            value={targetWeight}
            onChange={(e) => setTargetWeight(e.target.value)}
            required
          />
          <Input
            label="Target months"
            name="target_months"
            type="number"
            min={1}
            max={12}
            value={targetMonths}
            onChange={(e) => setTargetMonths(e.target.value)}
            required
          />
        </div>
      ) : null}

      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <Button type="submit" label={loading ? "Saving…" : "Save & continue"} isLoading={loading} />
    </form>
  );
}
