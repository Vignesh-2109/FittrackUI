"use client";

import type { ChangeEvent, ReactElement } from "react";

function num(v: string): number {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : 0;
}

function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

type DayRow = Record<string, unknown>;
type ExRow = Record<string, unknown>;

export function GymScheduleTable({
  scheduleData,
  onScheduleDataChange,
}: Readonly<{
  scheduleData: Record<string, unknown>;
  onScheduleDataChange: (next: Record<string, unknown>) => void;
}>): ReactElement {
  const days = (scheduleData.days as DayRow[] | undefined) ?? [];

  function setDayField(dayIdx: number, key: string, value: string | boolean): void {
    const next = clone(scheduleData);
    const d = [...((next.days as DayRow[]) ?? [])];
    const row = { ...d[dayIdx], [key]: typeof value === "boolean" ? value : value };
    d[dayIdx] = row;
    next.days = d;
    onScheduleDataChange(next);
  }

  function setExerciseField(dayIdx: number, exIdx: number, key: string, value: string): void {
    const next = clone(scheduleData);
    const d = [...((next.days as DayRow[]) ?? [])];
    const row = { ...d[dayIdx] };
    const exercises = [...((row.exercises as ExRow[]) ?? [])];
    const ex = { ...exercises[exIdx] };
    if (key === "sets" || key === "rest_seconds") {
      (ex as Record<string, unknown>)[key] = num(value);
    } else {
      (ex as Record<string, unknown>)[key] = value;
    }
    exercises[exIdx] = ex;
    row.exercises = exercises;
    d[dayIdx] = row;
    next.days = d;
    onScheduleDataChange(next);
  }

  const inputCls =
    "min-w-[3rem] max-w-full rounded border border-[#2A2A2A] bg-[#0D0D0D] px-1.5 py-1 text-xs text-white focus:border-[#00FF87] sm:text-sm";

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[640px] space-y-6">
        {days.map((day, dayIdx) => (
          <div key={dayIdx} className="rounded-lg border border-[#2A2A2A] bg-[#0D0D0D] p-4">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <label className="text-xs text-neutral-400">
                Day
                <input
                  className={`${inputCls} ml-2 w-28 sm:w-36`}
                  value={String(day.day ?? "")}
                  onChange={(e) => setDayField(dayIdx, "day", e.target.value)}
                />
              </label>
              <input
                className={`${inputCls} w-40 sm:w-56`}
                placeholder="Focus"
                value={String(day.focus ?? "")}
                onChange={(e) => setDayField(dayIdx, "focus", e.target.value)}
              />
              <label className="flex items-center gap-2 text-xs text-neutral-300">
                <input
                  type="checkbox"
                  checked={Boolean(day.is_rest_day)}
                  onChange={(e) => setDayField(dayIdx, "is_rest_day", e.target.checked)}
                  className="accent-[#00FF87]"
                />
                Rest day
              </label>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#2A2A2A] text-neutral-500">
                    <th className="py-2 pr-2">Exercise</th>
                    <th className="py-2 pr-2">Sets</th>
                    <th className="py-2 pr-2">Reps</th>
                    <th className="py-2 pr-2">Rest (s)</th>
                    <th className="py-2 pr-2">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {((day.exercises as ExRow[]) ?? []).map((ex, exIdx) => (
                    <tr key={exIdx} className="border-b border-[#1A1A1A]">
                      <td className="py-1 pr-1">
                        <input
                          className={`${inputCls} w-full min-w-[8rem]`}
                          value={String(ex.name ?? "")}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            setExerciseField(dayIdx, exIdx, "name", e.target.value)
                          }
                        />
                      </td>
                      <td className="py-1 pr-1">
                        <input
                          type="number"
                          className={`${inputCls} w-14`}
                          value={String(ex.sets ?? "")}
                          onChange={(e) => setExerciseField(dayIdx, exIdx, "sets", e.target.value)}
                        />
                      </td>
                      <td className="py-1 pr-1">
                        <input
                          className={`${inputCls} w-20`}
                          value={String(ex.reps ?? "")}
                          onChange={(e) => setExerciseField(dayIdx, exIdx, "reps", e.target.value)}
                        />
                      </td>
                      <td className="py-1 pr-1">
                        <input
                          type="number"
                          className={`${inputCls} w-16`}
                          value={String(ex.rest_seconds ?? "")}
                          onChange={(e) => setExerciseField(dayIdx, exIdx, "rest_seconds", e.target.value)}
                        />
                      </td>
                      <td className="py-1 pr-1">
                        <input
                          className={`${inputCls} w-full min-w-[6rem]`}
                          value={String(ex.notes ?? "")}
                          onChange={(e) => setExerciseField(dayIdx, exIdx, "notes", e.target.value)}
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
    </div>
  );
}
