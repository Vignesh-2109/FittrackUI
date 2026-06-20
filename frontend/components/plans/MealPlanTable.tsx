"use client";

import type { ChangeEvent, ReactElement } from "react";

function num(v: string): number {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

type DayRow = Record<string, unknown>;
type MealRow = Record<string, unknown>;
type ItemRow = Record<string, unknown>;

export function MealPlanTable({
  planData,
  onPlanDataChange,
}: Readonly<{
  planData: Record<string, unknown>;
  onPlanDataChange: (next: Record<string, unknown>) => void;
}>): ReactElement {
  const days = (planData.days as DayRow[] | undefined) ?? [];
  const targets = (planData.daily_targets as Record<string, unknown> | undefined) ?? {};

  function setTargets(key: string, value: string): void {
    const next = clone(planData);
    const t = { ...(next.daily_targets as Record<string, unknown>) };
    t[key] = num(value);
    next.daily_targets = t;
    onPlanDataChange(next);
  }

  function setDayField(dayIdx: number, key: string, value: string | boolean): void {
    const next = clone(planData);
    const d = [...((next.days as DayRow[]) ?? [])];
    const row = { ...d[dayIdx] };
    row[key] = typeof value === "boolean" ? value : value;
    d[dayIdx] = row;
    next.days = d;
    onPlanDataChange(next);
  }

  function setMealField(dayIdx: number, mealIdx: number, key: string, value: string): void {
    const next = clone(planData);
    const d = [...((next.days as DayRow[]) ?? [])];
    const row = { ...d[dayIdx] };
    const meals = [...((row.meals as MealRow[]) ?? [])];
    const meal = { ...meals[mealIdx], [key]: value };
    meals[mealIdx] = meal;
    row.meals = meals;
    d[dayIdx] = row;
    next.days = d;
    onPlanDataChange(next);
  }

  function setItemField(
    dayIdx: number,
    mealIdx: number,
    itemIdx: number,
    key: string,
    value: string,
  ): void {
    const next = clone(planData);
    const d = [...((next.days as DayRow[]) ?? [])];
    const row = { ...d[dayIdx] };
    const meals = [...((row.meals as MealRow[]) ?? [])];
    const meal = { ...meals[mealIdx] };
    const items = [...((meal.items as ItemRow[]) ?? [])];
    const item = { ...items[itemIdx] };
    if (["grams", "calories", "protein_g", "carbs_g", "fats_g"].includes(key)) {
      (item as Record<string, unknown>)[key] = num(value);
    } else {
      (item as Record<string, unknown>)[key] = value;
    }
    items[itemIdx] = item;
    meal.items = items;
    meals[mealIdx] = meal;
    row.meals = meals;
    d[dayIdx] = row;
    next.days = d;
    onPlanDataChange(next);
  }

  const inputCls =
    "min-w-[4rem] max-w-full rounded border border-[#2A2A2A] bg-[#0D0D0D] px-1.5 py-1 text-xs text-white focus:border-[#00FF87] sm:text-sm";

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#2A2A2A] bg-[#0D0D0D] p-4">
        <p className="mb-3 text-xs font-medium uppercase tracking-wide text-neutral-500">Daily targets</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["calories", "protein_g", "carbs_g", "fats_g"] as const).map((k) => (
            <label key={k} className="flex flex-col gap-1 text-xs text-neutral-400">
              {k.replace("_", " ")}
              <input
                type="number"
                className={inputCls}
                value={String(targets[k] ?? "")}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setTargets(k, e.target.value)}
              />
            </label>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px] space-y-6">
          {days.map((day, dayIdx) => (
            <div key={dayIdx} className="rounded-lg border border-[#2A2A2A] bg-[#0D0D0D] p-4">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <label className="text-xs text-neutral-400">
                  Day label
                  <input
                    className={`${inputCls} ml-2 w-32 sm:w-40`}
                    value={String(day.day ?? "")}
                    onChange={(e) => setDayField(dayIdx, "day", e.target.value)}
                  />
                </label>
                <label className="flex items-center gap-2 text-xs text-neutral-300">
                  <input
                    type="checkbox"
                    checked={Boolean(day.is_gym_day)}
                    onChange={(e) => setDayField(dayIdx, "is_gym_day", e.target.checked)}
                    className="accent-[#00FF87]"
                  />
                  Gym day
                </label>
              </div>

              {((day.meals as MealRow[]) ?? []).map((meal, mealIdx) => (
                <div key={mealIdx} className="mb-4 border-t border-[#2A2A2A] pt-4 first:border-t-0 first:pt-0">
                  <div className="mb-2 flex flex-wrap gap-2">
                    <input
                      className={`${inputCls} w-28`}
                      placeholder="Meal"
                      value={String(meal.meal ?? "")}
                      onChange={(e) => setMealField(dayIdx, mealIdx, "meal", e.target.value)}
                    />
                    <input
                      className={`${inputCls} w-24`}
                      placeholder="Time"
                      value={String(meal.time ?? "")}
                      onChange={(e) => setMealField(dayIdx, mealIdx, "time", e.target.value)}
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#2A2A2A] text-neutral-500">
                          <th className="py-2 pr-2">Item</th>
                          <th className="py-2 pr-2">g</th>
                          <th className="py-2 pr-2">State</th>
                          <th className="py-2 pr-2">kcal</th>
                          <th className="py-2 pr-2">P</th>
                          <th className="py-2 pr-2">C</th>
                          <th className="py-2 pr-2">F</th>
                        </tr>
                      </thead>
                      <tbody>
                        {((meal.items as ItemRow[]) ?? []).map((item, itemIdx) => (
                          <tr key={itemIdx} className="border-b border-[#1A1A1A]">
                            <td className="py-1 pr-1">
                              <input
                                className={`${inputCls} w-full min-w-[6rem]`}
                                value={String(item.name ?? "")}
                                onChange={(e) => setItemField(dayIdx, mealIdx, itemIdx, "name", e.target.value)}
                              />
                            </td>
                            <td className="py-1 pr-1">
                              <input
                                type="number"
                                className={`${inputCls} w-16`}
                                value={String(item.grams ?? "")}
                                onChange={(e) => setItemField(dayIdx, mealIdx, itemIdx, "grams", e.target.value)}
                              />
                            </td>
                            <td className="py-1 pr-1">
                              <input
                                className={`${inputCls} w-20`}
                                value={String(item.state ?? "")}
                                onChange={(e) => setItemField(dayIdx, mealIdx, itemIdx, "state", e.target.value)}
                              />
                            </td>
                            <td className="py-1 pr-1">
                              <input
                                type="number"
                                className={`${inputCls} w-16`}
                                value={String(item.calories ?? "")}
                                onChange={(e) => setItemField(dayIdx, mealIdx, itemIdx, "calories", e.target.value)}
                              />
                            </td>
                            <td className="py-1 pr-1">
                              <input
                                type="number"
                                className={`${inputCls} w-14`}
                                value={String(item.protein_g ?? "")}
                                onChange={(e) => setItemField(dayIdx, mealIdx, itemIdx, "protein_g", e.target.value)}
                              />
                            </td>
                            <td className="py-1 pr-1">
                              <input
                                type="number"
                                className={`${inputCls} w-14`}
                                value={String(item.carbs_g ?? "")}
                                onChange={(e) => setItemField(dayIdx, mealIdx, itemIdx, "carbs_g", e.target.value)}
                              />
                            </td>
                            <td className="py-1 pr-1">
                              <input
                                type="number"
                                className={`${inputCls} w-14`}
                                value={String(item.fats_g ?? "")}
                                onChange={(e) => setItemField(dayIdx, mealIdx, itemIdx, "fats_g", e.target.value)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
