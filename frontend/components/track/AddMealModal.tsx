"use client";

import type { FormEvent, ReactElement } from "react";
import { useState } from "react";
import { Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { postMealEntry } from "@/lib/api";

type Row = { food_item: string; grams: string };

export function AddMealModal({
  open,
  onClose,
  accessToken,
  profileId,
  logDate,
  onSaved,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  accessToken: string;
  profileId: string;
  logDate: string;
  onSaved: () => void;
}>): ReactElement | null {
  const [title, setTitle] = useState("Snack");
  const [rows, setRows] = useState<Row[]>([{ food_item: "", grams: "100" }]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  function addRow(): void {
    setRows((r) => [...r, { food_item: "", grams: "100" }]);
  }

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    const items = rows
      .map((r) => ({ food_item: r.food_item.trim(), grams: Number.parseFloat(r.grams) }))
      .filter((r) => r.food_item && Number.isFinite(r.grams) && r.grams > 0);
    if (!items.length) {
      setError("Add at least one food item with a valid gram amount.");
      return;
    }
    setLoading(true);
    try {
      await postMealEntry(accessToken, profileId, {
        log_date: logDate,
        meal_title: title.trim() || "Meal",
        items,
      });
      onSaved();
      onClose();
      setTitle("Snack");
      setRows([{ food_item: "", grams: "100" }]);
      toast.success("Meal logged", { description: "Macros were estimated and totals updated." });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to log meal.";
      setError(msg);
      toast.error("Meal not saved", { description: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-meal-title"
    >
      <Card className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 shadow-glow">
        <button
          type="button"
          className="absolute right-4 top-4 rounded-lg p-2 text-zinc-500 transition hover:bg-white/10 hover:text-white"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 id="add-meal-title" className="pr-10 text-lg font-semibold text-white">
          Add meal
        </h2>
        <p className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
          <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden />
          Macros are estimated with AI from your ingredients list.
        </p>
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <Input label="Meal title" name="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          {rows.map((row, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              <Input
                label={`Food ${i + 1}`}
                name={`f-${i}`}
                value={row.food_item}
                onChange={(e) => {
                  const next = [...rows];
                  next[i] = { ...next[i], food_item: e.target.value };
                  setRows(next);
                }}
                placeholder="e.g. Greek yogurt"
              />
              <Input
                label="Grams"
                name={`g-${i}`}
                type="number"
                min={1}
                value={row.grams}
                onChange={(e) => {
                  const next = [...rows];
                  next[i] = { ...next[i], grams: e.target.value };
                  setRows(next);
                }}
              />
            </div>
          ))}
          <Button type="button" variant="secondary" label="Add food row" onClick={addRow} />
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="submit" label={loading ? "Calculating…" : "Calculate & save"} isLoading={loading} />
            <Button type="button" variant="ghost" label="Cancel" onClick={onClose} />
          </div>
        </form>
      </Card>
    </div>
  );
}
