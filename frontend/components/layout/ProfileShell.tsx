"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Loader2 } from "lucide-react";
import { useSession } from "next-auth/react";

import { ActiveProfileMarker } from "@/components/profiles/ActiveProfileMarker";
import { ProfileNav } from "@/components/layout/ProfileNav";
import { Skeleton } from "@/components/ui/Skeleton";
import { fetchProfile } from "@/lib/api";
import { formatGoalType, formatPlanStatus } from "@/lib/profile-nav";
import { cn } from "@/lib/cn";
import type { Profile } from "@/types/profile";

export type ProfileShellProps = Readonly<{
  profileId: string;
  /** When provided (server pages), skips client fetch. */
  profile?: Profile | null;
  children: ReactNode;
  pageTitle?: string;
  pageDescription?: string;
  className?: string;
}>;

export function ProfileShell({
  profileId,
  profile: initialProfile,
  children,
  pageTitle,
  pageDescription,
  className,
}: ProfileShellProps): JSX.Element {
  const { data: session } = useSession();
  const token = session?.accessToken ?? "";

  const [profile, setProfile] = useState<Profile | null>(initialProfile ?? null);
  const [loading, setLoading] = useState(!initialProfile);

  const loadProfile = useCallback(async () => {
    if (!token || initialProfile) return;
    setLoading(true);
    try {
      const p = await fetchProfile(token, profileId);
      setProfile(p);
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [token, profileId, initialProfile]);

  useEffect(() => {
    if (initialProfile) {
      setProfile(initialProfile);
      setLoading(false);
      return;
    }
    void loadProfile();
  }, [initialProfile, loadProfile]);

  const avatarColor = profile?.avatar_color ?? "#27272a";

  return (
    <div className={cn("mx-auto max-w-4xl space-y-6 px-4 pb-10 pt-6 md:px-8 md:pt-8", className)}>
      <ActiveProfileMarker profileId={profileId} />

      {/* Profile identity bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {loading ? (
            <Skeleton className="h-14 w-14 shrink-0 rounded-2xl" />
          ) : (
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 text-xl font-bold text-white shadow-inner"
              style={{
                background: `linear-gradient(145deg, ${avatarColor}, rgba(9,9,11,0.85))`,
              }}
              aria-hidden
            >
              {profile?.name?.charAt(0).toUpperCase() ?? "?"}
            </div>
          )}
          <div className="min-w-0">
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-7 w-40" />
                <Skeleton className="h-4 w-56" />
              </div>
            ) : (
              <>
                <h1 className="truncate text-xl font-semibold tracking-tight text-white sm:text-2xl">
                  {profile?.name ?? "Profile"}
                </h1>
                <p className="mt-0.5 text-sm text-zinc-500">
                  BMI <span className="text-zinc-300">{profile?.bmi ?? "—"}</span>
                  {" · "}
                  Goal <span className="text-zinc-300">{formatGoalType(profile?.goal_type)}</span>
                  {" · "}
                  Plan{" "}
                  <span className="text-accent">{formatPlanStatus(profile?.plan_status ?? "pending")}</span>
                </p>
              </>
            )}
          </div>
        </div>
        <Link
          href="/profiles"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 self-start rounded-xl border border-white/[0.1] bg-white/[0.03] px-4 py-2.5 text-sm text-zinc-300 transition hover:border-accent/35 hover:text-white sm:self-center"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          All profiles
        </Link>
      </div>

      {/* Section tabs */}
      <ProfileNav profileId={profileId} />

      {/* Page content */}
      <section className="space-y-6">
        {(pageTitle || pageDescription) && (
          <header className="space-y-1 border-b border-white/[0.06] pb-5">
            {pageTitle ? <h2 className="text-lg font-semibold text-white sm:text-xl">{pageTitle}</h2> : null}
            {pageDescription ? (
              <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">{pageDescription}</p>
            ) : null}
          </header>
        )}
        {children}
      </section>

      {loading && !profile ? (
        <div className="pointer-events-none fixed bottom-4 right-4 flex items-center gap-2 rounded-full border border-white/10 bg-ink-raised/95 px-3 py-2 text-xs text-zinc-400 shadow-card backdrop-blur-md">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          Loading profile…
        </div>
      ) : null}
    </div>
  );
}
