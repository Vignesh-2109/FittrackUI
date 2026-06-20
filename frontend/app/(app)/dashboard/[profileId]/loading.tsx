import { Skeleton } from "@/components/ui/Skeleton";

export default function DashboardLoading(): JSX.Element {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 md:p-10">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-4 w-full max-w-lg" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
    </div>
  );
}
