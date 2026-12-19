import { LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";

export function OrdersListSkeleton() {
  return (
    <LoadingRegion label="Loading orders" className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-border bg-card p-4 shadow-card sm:p-5">
            <TextSkeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-28" />
          </div>
        ))}
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-4 p-4">
            <div className="space-y-2">
              <TextSkeleton className="w-36" />
              <TextSkeleton className="h-3 w-48" />
            </div>
            <TextSkeleton className="w-24" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function OrderDetailSkeleton() {
  return (
    <LoadingRegion label="Loading order" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <TextSkeleton className="w-72" />
      </div>
      <Skeleton className="h-32 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </LoadingRegion>
  );
}

export function SaleFormSkeleton() {
  return (
    <LoadingRegion label="Loading sale form" className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </LoadingRegion>
  );
}
