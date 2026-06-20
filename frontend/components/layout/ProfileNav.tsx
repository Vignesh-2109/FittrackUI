"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { PROFILE_TABS, activeTabFromPathname } from "@/lib/profile-nav";

export function ProfileNav({ profileId }: Readonly<{ profileId: string }>): JSX.Element {
  const pathname = usePathname();
  const active = activeTabFromPathname(pathname);

  return (
    <nav aria-label="Profile sections" className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
      {PROFILE_TABS.map((tab) => {
        const isActive = tab.id === active;
        const Icon = tab.icon;
        return (
          <Link
            key={tab.id}
            href={tab.href(profileId)}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group flex min-h-[88px] flex-col justify-between rounded-2xl border p-4 transition-all duration-200",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-ink",
              isActive
                ? "border-accent/50 bg-accent/10 shadow-glow"
                : "border-white/[0.08] bg-white/[0.03] hover:border-accent/30 hover:bg-white/[0.06] active:scale-[0.98]",
            )}
          >
            <Icon
              className={cn("h-6 w-6 shrink-0 transition-transform group-hover:scale-110", tab.iconClass)}
              strokeWidth={1.5}
              aria-hidden
            />
            <div className="mt-3">
              <p className={cn("text-sm font-semibold", isActive ? "text-white" : "text-zinc-200")}>{tab.label}</p>
              <p className="mt-0.5 line-clamp-1 text-[11px] leading-snug text-zinc-500">{tab.description}</p>
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
