import { ButtonSkeleton, LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";

export function InventoryPageSkeleton() {
  return (
    <LoadingRegion label="Loading inventory" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
            <TextSkeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-24" />
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <ButtonSkeleton className="w-24" />
        <ButtonSkeleton className="w-32" />
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <TextSkeleton className="w-48" />
              <TextSkeleton className="h-3 w-28" />
            </div>
            <TextSkeleton className="hidden w-20 sm:block" />
            <TextSkeleton className="w-16" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
