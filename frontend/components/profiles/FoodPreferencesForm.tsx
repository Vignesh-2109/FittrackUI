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
import { saveFoodPreferences } from "@/lib/api";
import { fieldInputClass, fieldLabelClass } from "@/lib/field-styles";

function splitTags(raw: string): string[] {
  return raw
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function FoodPreferencesForm({ profileId }: Readonly<{ profileId: string }>): ReactElement {
  const router = useRouter();
  const { data: session, status } = useSession();
  const token = session?.accessToken ?? "";

  const [likes, setLikes] = useState("oats, berries, greek yogurt");
  const [dislikes, setDislikes] = useState("");
  const [allergies, setAllergies] = useState("");
  const [creatineInterested, setCreatineInterested] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError(null);
    if (!token) {
      toast.error("Not signed in", { description: "Refresh the page or sign in again." });
      return;
    }
    setLoading(true);
    try {
      await saveFoodPreferences(token, profileId, {
        food_likes: splitTags(likes),
        food_dislikes: splitTags(dislikes),
        allergies: splitTags(allergies),
        creatine_info: { interested: creatineInterested },
        protein_info: null,
      });
      toast.success("Preferences saved", { description: "Next: queue your AI-generated plan." });
      router.push(`/onboarding/${profileId}/plan`);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not save preferences.";
      setError(msg);
      toast.error("Save failed", { description: msg });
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
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <p className="text-sm leading-relaxed text-zinc-400">
        Separate foods with commas or new lines. We trim whitespace and skip empty tokens.
      </p>
      <div className="space-y-1.5">
        <label className={fieldLabelClass} htmlFor="likes">
          Likes
        </label>
        <textarea
          id="likes"
          name="likes"
          rows={3}
          className={fieldInputClass}
          value={likes}
          onChange={(e) => setLikes(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <label className={fieldLabelClass} htmlFor="dislikes">
          Dislikes
        </label>
        <textarea
          id="dislikes"
          name="dislikes"
          rows={2}
          className={fieldInputClass}
          value={dislikes}
          onChange={(e) => setDislikes(e.target.value)}
        />
      </div>
      <Input label="Allergies (comma-separated)" name="allergies" value={allergies} onChange={(e) => setAllergies(e.target.value)} />
      <label className="flex cursor-pointer items-center gap-2 text-sm text-zinc-200">
        <input
          type="checkbox"
          checked={creatineInterested}
          onChange={(e) => setCreatineInterested(e.target.checked)}
          className="h-4 w-4 rounded border-white/20 bg-ink text-accent focus:ring-accent"
        />
        Interested in creatine guidance
      </label>
      {error ? (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" label={loading ? "Saving…" : "Save & continue"} isLoading={loading} />
    </form>
  );
}
