import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { formatGoalType, formatPlanStatus } from "@/lib/profile-nav";
import { cn } from "@/lib/cn";
import type { Profile } from "@/types/profile";

export function ProfileListCard({ profile }: Readonly<{ profile: Profile }>): JSX.Element {
  const color = profile.avatar_color ?? "#2ee6a8";

  return (
    <li>
      <Link
        href={`/dashboard/${profile.id}`}
        className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
      >
        <Card
          className={cn(
            "relative overflow-hidden p-6 transition-all duration-200 sm:p-8",
            "group-hover:border-accent/40 group-hover:shadow-glow group-active:scale-[0.99]",
          )}
        >
          <div
            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-35"
            style={{ backgroundColor: color }}
            aria-hidden
          />
          <div className="relative flex items-start gap-5">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/10 text-2xl font-bold text-white shadow-inner sm:h-[72px] sm:w-[72px]"
              style={{
                background: `linear-gradient(145deg, ${color}, rgba(9,9,11,0.7))`,
              }}
              aria-hidden
            >
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xl font-semibold text-white sm:text-2xl">{profile.name}</p>
                  <p className="mt-2 text-sm text-zinc-400">
                    BMI <span className="font-medium text-zinc-200">{profile.bmi}</span>
                    {" · "}
                    {formatGoalType(profile.goal_type)}
                  </p>
                </div>
                <ChevronRight
                  className="mt-1 h-6 w-6 shrink-0 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:text-accent"
                  aria-hidden
                />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium",
                    profile.plan_status === "ready"
                      ? "bg-accent/15 text-accent"
                      : profile.plan_status === "generating"
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-white/[0.06] text-zinc-400",
                  )}
                >
                  Plan: {formatPlanStatus(profile.plan_status)}
                </span>
                {profile.email_reminders_enabled ? (
                  <span className="rounded-lg bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-300">
                    Email reminders on
                  </span>
                ) : null}
              </div>
              <p className="mt-4 text-sm font-medium text-accent opacity-0 transition group-hover:opacity-100">
                Open profile →
              </p>
            </div>
          </div>
        </Card>
      </Link>
    </li>
  );
}
