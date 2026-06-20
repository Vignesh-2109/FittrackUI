import { Skeleton } from "@/components/ui/Skeleton";

export default function ProfilesLoading(): JSX.Element {
  return (
    <div className="mx-auto max-w-2xl space-y-8 p-6 md:p-10">
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-12 w-36 rounded-xl" />
        <Skeleton className="h-12 w-28 rounded-xl" />
        <Skeleton className="h-12 w-24 rounded-xl" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-36 rounded-2xl" />
      </div>
    </div>
  );
}
