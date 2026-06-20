"use client";

import type { ReactElement } from "react";

import { Beef, Flame, Leaf, Wheat } from "lucide-react";

import type { DailyBundle, MacroTargets } from "@/types/track";

function pct(current: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}

export function MacroProgressBars({
  totals,
  targets,
}: Readonly<{
  totals: Pick<DailyBundle, "total_calories" | "total_protein_g" | "total_carbs_g" | "total_fats_g">;
  targets: MacroTargets | null;
}>): ReactElement {
  if (!targets) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-6 text-center text-sm text-zinc-500">
        Generate an active meal plan to see daily macro targets and progress bars here.
      </div>
    );
  }

  const rows: {
    key: keyof MacroTargets;
    label: string;
    cur: number;
    tgt: number;
    unit: string;
    icon: ReactElement;
  }[] = [
    {
      key: "calories",
      label: "Calories",
      cur: totals.total_calories,
      tgt: targets.calories,
      unit: "kcal",
      icon: <Flame className="h-4 w-4 text-orange-400" aria-hidden />,
    },
    {
      key: "protein_g",
      label: "Protein",
      cur: totals.total_protein_g,
      tgt: targets.protein_g,
      unit: "g",
      icon: <Beef className="h-4 w-4 text-rose-400/90" aria-hidden />,
    },
    {
      key: "carbs_g",
      label: "Carbs",
      cur: totals.total_carbs_g,
      tgt: targets.carbs_g,
      unit: "g",
      icon: <Wheat className="h-4 w-4 text-amber-400/90" aria-hidden />,
    },
    {
      key: "fats_g",
      label: "Fats",
      cur: totals.total_fats_g,
      tgt: targets.fats_g,
      unit: "g",
      icon: <Leaf className="h-4 w-4 text-emerald-400/90" aria-hidden />,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {rows.map((r) => (
        <div
          key={r.key}
          className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-white/[0.04] to-transparent p-4 shadow-inner"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
              {r.icon}
              {r.label}
            </div>
            <span className="text-xs text-zinc-400">
              {Math.round(r.cur)} / {r.tgt} {r.unit}
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-800/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent to-emerald-300 transition-all duration-500"
              style={{ width: `${pct(r.cur, r.tgt)}%` }}
            />
          </div>
          <p className="mt-2 text-right text-[11px] text-zinc-600">{pct(r.cur, r.tgt)}% of target</p>
        </div>
      ))}
    </div>
  );
}
