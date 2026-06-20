"use client";

import type { FormEvent, ReactElement } from "react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { createProfile } from "@/lib/api";
import { PROFESSION_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/cn";
import { fieldInputClass, fieldLabelClass } from "@/lib/field-styles";

const COUNTRIES = [
  "India",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Other",
];

function computeBmi(weightKg: number, heightCm: number): number {
  const h = heightCm / 100;
  if (h <= 0) return 0;
  return Math.round((weightKg / (h * h)) * 100) / 100;
}

export function ProfileCreateForm(): ReactElement {
  const router = useRouter();
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [name, setName] = useState("");
  const [age, setAge] = useState("28");
  const [heightCm, setHeightCm] = useState("175");
  const [weightKg, setWeightKg] = useState("75");
  const [profession, setProfession] = useState<string>(PROFESSION_OPTIONS[2]);
  const [country, setCountry] = useState("India");
  const [region, setRegion] = useState("");
  const [drinksAlcohol, setDrinksAlcohol] = useState(false);
  const [smokes, setSmokes] = useState(false);
  const [isNonVeg, setIsNonVeg] = useState(false);
  const [doesGym, setDoesGym] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const bmiPreview = useMemo(() => {
    const w = Number.parseFloat(weightKg);
    const h = Number.parseFloat(heightCm);
    if (!Number.isFinite(w) || !Number.isFinite(h)) return null;
    return computeBmi(w, h);
  }, [weightKg, heightCm]);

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
        name: name.trim(),
        age: Number.parseInt(age, 10),
        height_cm: Number.parseFloat(heightCm),
        weight_kg: Number.parseFloat(weightKg),
        profession,
        country,
        drinks_alcohol: drinksAlcohol,
        smokes: smokes,
        is_non_veg: isNonVeg,
        does_gym: doesGym,
      };
      if (region.trim()) {
        body.region = region.trim();
      }
      const profile = await createProfile(token, body);
      toast.success("Profile created", { description: "Next: set your goal on the following step." });
      router.push(`/onboarding/${profile.id}/goal`);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not create profile.";
      setError(msg);
      toast.error("Could not save profile", { description: msg });
    } finally {
      setLoading(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Preparing form…
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Display name" name="name" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="Age" name="age" type="number" min={10} max={100} value={age} onChange={(e) => setAge(e.target.value)} required />
        <Input
          label="Height (cm)"
          name="height_cm"
          type="number"
          min={50}
          max={300}
          step={0.1}
          value={heightCm}
          onChange={(e) => setHeightCm(e.target.value)}
          required
        />
        <Input
          label="Weight (kg)"
          name="weight_kg"
          type="number"
          min={20}
          max={500}
          step={0.1}
          value={weightKg}
          onChange={(e) => setWeightKg(e.target.value)}
          required
        />
      </div>

      {bmiPreview !== null ? (
        <p className="text-sm text-neutral-400">
          BMI preview: <span className="font-medium text-accent">{bmiPreview}</span>
        </p>
      ) : null}

      <div className="flex flex-col gap-1">
        <label className={fieldLabelClass} htmlFor="profession">
          Day-to-day activity
        </label>
        <select
          id="profession"
          name="profession"
          className={fieldInputClass}
          value={profession}
          onChange={(e) => setProfession(e.target.value)}
        >
          {PROFESSION_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <label className={fieldLabelClass} htmlFor="country">
            Country
          </label>
          <select
            id="country"
            name="country"
            className={fieldInputClass}
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <Input label="Region / state (optional)" name="region" value={region} onChange={(e) => setRegion(e.target.value)} />
      </div>

      <fieldset className="space-y-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
        <legend className={cn(fieldLabelClass, "px-1")}>Lifestyle</legend>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-200">
          <input
            type="checkbox"
            checked={drinksAlcohol}
            onChange={(e) => setDrinksAlcohol(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-ink text-accent focus:ring-accent"
          />
          Drinks alcohol
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-200">
          <input
            type="checkbox"
            checked={smokes}
            onChange={(e) => setSmokes(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-ink text-accent focus:ring-accent"
          />
          Smokes
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-200">
          <input
            type="checkbox"
            checked={isNonVeg}
            onChange={(e) => setIsNonVeg(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-ink text-accent focus:ring-accent"
          />
          Non-vegetarian
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-200">
          <input
            type="checkbox"
            checked={doesGym}
            onChange={(e) => setDoesGym(e.target.checked)}
            className="h-4 w-4 rounded border-white/20 bg-ink text-accent focus:ring-accent"
          />
          Goes to gym
        </label>
      </fieldset>

      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}

      <Button type="submit" label={loading ? "Saving…" : "Save & continue"} isLoading={loading} />
    </form>
  );
}
