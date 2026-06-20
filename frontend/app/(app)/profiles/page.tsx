import type { ReactElement } from "react";
import Image from "next/image";
import Link from "next/link";
import { LayoutDashboard, Plus } from "lucide-react";
import { redirect } from "next/navigation";

import { EmptyState } from "@/components/empty/EmptyState";
import { SignOutButton } from "./SignOutButton";
import { ProfileListCard } from "@/components/profiles/ProfileListCard";
import { Alert } from "@/components/ui/Alert";
import { PageHeader } from "@/components/layout/PageHeader";
import { fetchProfiles } from "@/lib/api";
import { auth } from "@/lib/auth";

export default async function ProfilesPage(): Promise<ReactElement> {
  const session = await auth();
  if (!session?.accessToken) {
    redirect("/login");
  }

  let profiles: Awaited<ReturnType<typeof fetchProfiles>>;
  let loadError: string | null = null;
  try {
    profiles = await fetchProfiles(session.accessToken);
  } catch (e) {
    profiles = [];
    loadError = e instanceof Error ? e.message : "We could not reach the server.";
  }

  return (
    <main className="mx-auto max-w-2xl space-y-8 p-6 md:p-10">
      <PageHeader
        eyebrow="Profiles"
        title="Who are you training as today?"
        description={
          session.user?.email
            ? `Signed in as ${session.user.email}. Tap a profile to open its workspace — log meals, view stats, and manage plans.`
            : "Tap a profile to open its workspace."
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/profiles/new"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden />
              New profile
            </Link>
            <SignOutButton />
          </div>
        }
      />

      {loadError ? (
        <Alert variant="error" title="Could not load profiles">
          {loadError} Start Docker and the API, then refresh.
        </Alert>
      ) : null}

      {profiles.length === 0 && !loadError ? (
        <EmptyState
          icon={LayoutDashboard}
          title="No profiles yet"
          description="Create your first profile — we will walk you through goal, food preferences, and an AI-generated plan."
          action={
            <Link
              href="/profiles/new"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground shadow-glow"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Create your first profile
            </Link>
          }
        />
      ) : null}

      {profiles.length > 0 ? (
        <p className="text-sm text-zinc-500">
          <span className="font-medium text-zinc-300">{profiles.length}</span>{" "}
          {profiles.length === 1 ? "profile" : "profiles"} — select one to continue
        </p>
      ) : null}

      <ul className="space-y-4">
        {profiles.map((p) => (
          <ProfileListCard key={p.id} profile={p} />
        ))}
      </ul>

      <p className="text-center text-xs text-zinc-600">
        <span className="inline-flex items-center gap-1.5">
          <Image src="/fittrack-mark.svg" alt="" width={14} height={14} className="opacity-60" />
          FitTrack — one profile, one focus.
        </span>
      </p>
    </main>
  );
}
