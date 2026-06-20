import { Skeleton } from "@/components/ui/Skeleton";

/** Inline loading blocks for stats page (inside ProfileShell). */
export function StatsPageSkeleton(): JSX.Element {
  return (
    <div className="space-y-6 py-2">
      <Skeleton className="h-36 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
      <Skeleton className="h-48 rounded-2xl" />
    </div>
  );
}
