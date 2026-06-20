import { Skeleton } from "@/components/ui/Skeleton";

import { TrackPageSkeleton } from "./TrackPageSkeleton";

/** Full-page skeleton while session loads on track route. */
export function TrackSessionSkeleton(): JSX.Element {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 md:px-8">
      <div className="flex gap-4">
        <Skeleton className="h-14 w-14 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <Skeleton key={i} className="h-[88px] rounded-2xl" />
        ))}
      </div>
      <TrackPageSkeleton />
    </div>
  );
}
