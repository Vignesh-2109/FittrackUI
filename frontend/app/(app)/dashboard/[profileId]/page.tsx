import type { ReactElement } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Sparkles, UtensilsCrossed } from "lucide-react";

import { ProfileShell } from "@/components/layout/ProfileShell";
import { Card } from "@/components/ui/Card";
import { fetchProfile } from "@/lib/api";
import { auth } from "@/lib/auth";
import { formatPlanStatus } from "@/lib/profile-nav";

export default async function DashboardPage({
  params,
}: Readonly<{
  params: { profileId: string };
}>): Promise<ReactElement> {
  const session = await auth();
  if (!session?.accessToken) {
    redirect("/login");
  }
  const { profileId } = params;

  let profile;
  try {
    profile = await fetchProfile(session.accessToken, profileId);
  } catch {
    redirect("/profiles");
  }

  const planReady = profile.plan_status === "ready";
  const planPending = profile.plan_status === "pending";
  const planGenerating = profile.plan_status === "generating";

  return (
    <ProfileShell
      profileId={profileId}
      profile={profile}
      pageTitle="Welcome back"
      pageDescription="Use the tabs above to jump anywhere in this profile. Start with Daily log if you are tracking today."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href={`/track/${profileId}`}
          className="group flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-accent/10 to-transparent p-5 transition hover:border-accent/40 hover:shadow-glow"
        >
          <UtensilsCrossed className="h-7 w-7 text-accent" strokeWidth={1.5} aria-hidden />
          <div>
            <p className="font-semibold text-white">Log today</p>
            <p className="mt-1 text-sm text-zinc-400">Add meals, weight, and your workout for any date.</p>
          </div>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-accent">
            Open daily log
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>

        {planPending || planGenerating ? (
          <Link
            href={`/onboarding/${profileId}/plan`}
            className="group flex flex-col gap-3 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-5 transition hover:border-violet-400/40"
          >
            <Sparkles className="h-7 w-7 text-violet-400" strokeWidth={1.5} aria-hidden />
            <div>
              <p className="font-semibold text-white">
                {planGenerating ? "Plan generating…" : "Generate your plan"}
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                {planGenerating
                  ? "We are building your meal and gym schedule. Check the AI plan tab for status."
                  : "Complete goal & food prefs, then queue AI plan generation."}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-violet-300">
              {planGenerating ? "View status" : "Get started"}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>
        ) : (
          <Card className="border-white/[0.06] bg-white/[0.02]">
            <p className="text-sm font-medium text-zinc-300">Plan status</p>
            <p className="mt-2 text-2xl font-semibold text-accent">{formatPlanStatus(profile.plan_status)}</p>
            <p className="mt-2 text-sm text-zinc-500">
              {planReady
                ? "Your meal and gym plans are ready. Edit them under Plans or start logging under Daily log."
                : "Something went wrong during generation. Open the AI plan tab to retry."}
            </p>
          </Card>
        )}
      </div>

      <Card className="border-dashed border-white/[0.1] bg-transparent">
        <p className="text-sm leading-relaxed text-zinc-400">
          <strong className="text-zinc-200">Tip:</strong> Each tab above is a full section for this profile — Goal,
          Food prefs, and AI plan live under Setup tabs; Settings controls email reminders.
        </p>
      </Card>
    </ProfileShell>
  );
}
