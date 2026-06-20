import { Skeleton } from "@/components/ui/Skeleton";

/** Inline loading blocks for track page (inside ProfileShell). */
export function TrackPageSkeleton(): JSX.Element {
  return (
    <div className="space-y-4 py-2">
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <Skeleton className="h-12 w-full max-w-xs rounded-xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
