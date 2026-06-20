import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Carrot,
  ClipboardList,
  LayoutDashboard,
  Settings2,
  Sparkles,
  Target,
  UtensilsCrossed,
} from "lucide-react";

export type ProfileTabId =
  | "home"
  | "log"
  | "stats"
  | "plans"
  | "goal"
  | "food"
  | "generate"
  | "settings";

export type ProfileTabDef = {
  id: ProfileTabId;
  label: string;
  description: string;
  href: (profileId: string) => string;
  icon: LucideIcon;
  iconClass: string;
};

export const PROFILE_TABS: ProfileTabDef[] = [
  {
    id: "home",
    label: "Home",
    description: "Overview & quick start",
    href: (id) => `/dashboard/${id}`,
    icon: LayoutDashboard,
    iconClass: "text-zinc-200",
  },
  {
    id: "log",
    label: "Daily log",
    description: "Meals, workout, weight",
    href: (id) => `/track/${id}`,
    icon: UtensilsCrossed,
    iconClass: "text-accent",
  },
  {
    id: "stats",
    label: "Statistics",
    description: "Charts & AI insights",
    href: (id) => `/stats/${id}`,
    icon: BarChart3,
    iconClass: "text-sky-400",
  },
  {
    id: "plans",
    label: "Plans",
    description: "Meal & gym schedules",
    href: (id) => `/plans/${id}`,
    icon: ClipboardList,
    iconClass: "text-amber-400",
  },
  {
    id: "goal",
    label: "Goal",
    description: "Target & feasibility",
    href: (id) => `/onboarding/${id}/goal`,
    icon: Target,
    iconClass: "text-rose-400",
  },
  {
    id: "food",
    label: "Food prefs",
    description: "Likes, dislikes, allergies",
    href: (id) => `/onboarding/${id}/food`,
    icon: Carrot,
    iconClass: "text-orange-300",
  },
  {
    id: "generate",
    label: "AI plan",
    description: "Generate meal & gym plan",
    href: (id) => `/onboarding/${id}/plan`,
    icon: Sparkles,
    iconClass: "text-violet-400",
  },
  {
    id: "settings",
    label: "Settings",
    description: "Email reminders",
    href: (id) => `/profiles/${id}/settings`,
    icon: Settings2,
    iconClass: "text-zinc-400",
  },
];

export function profileTabHref(profileId: string, tabId: ProfileTabId): string {
  const tab = PROFILE_TABS.find((t) => t.id === tabId);
  return tab ? tab.href(profileId) : `/dashboard/${profileId}`;
}

/** Map current URL to the active profile tab. */
export function activeTabFromPathname(pathname: string): ProfileTabId {
  if (pathname.includes("/track/")) return "log";
  if (pathname.includes("/stats/")) return "stats";
  if (pathname.includes("/plans/")) return "plans";
  if (pathname.includes("/settings")) return "settings";
  if (pathname.includes("/onboarding/") && pathname.endsWith("/goal")) return "goal";
  if (pathname.includes("/onboarding/") && pathname.endsWith("/food")) return "food";
  if (pathname.includes("/onboarding/") && pathname.endsWith("/plan")) return "generate";
  if (pathname.includes("/dashboard/")) return "home";
  return "home";
}

export function formatGoalType(goal: string | null | undefined): string {
  if (!goal) return "Not set";
  return goal.replace(/_/g, " ");
}

export function formatPlanStatus(status: string): string {
  const map: Record<string, string> = {
    pending: "Not started",
    generating: "Generating…",
    ready: "Ready",
    failed: "Failed",
  };
  return map[status] ?? status;
}
