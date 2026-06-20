import { Skeleton } from "@/components/ui/Skeleton";

/** Inline loading blocks for plans page (inside ProfileShell). */
export function PlansPageSkeleton(): JSX.Element {
  return (
    <div className="space-y-4 py-2">
      <Skeleton className="h-12 w-64 rounded-xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
