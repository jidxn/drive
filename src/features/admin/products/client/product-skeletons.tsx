import { ButtonSkeleton, FieldSkeleton, LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";

export function ProductsListSkeleton() {
  return (
    <LoadingRegion label="Loading products" className="space-y-6">
      <div className="flex flex-col gap-4 pb-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <TextSkeleton className="w-56" />
        </div>
        <div className="flex gap-2">
          <ButtonSkeleton className="w-28" />
          <ButtonSkeleton className="w-36" />
        </div>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Skeleton className="h-11 w-full lg:max-w-md" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-9 w-44" />
        </div>
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <Skeleton className="size-12 shrink-0 rounded-lg" />
            <div className="min-w-0 flex-1 space-y-2">
              <TextSkeleton className="w-48" />
              <TextSkeleton className="h-3 w-32" />
            </div>
            <TextSkeleton className="hidden w-24 sm:block" />
            <TextSkeleton className="w-20" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function ProductFormSkeleton() {
  return (
    <LoadingRegion label="Loading product form" className="space-y-6">
      <div className="flex flex-col gap-4 pb-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <TextSkeleton className="w-64" />
        </div>
        <div className="hidden gap-2 lg:flex">
          <ButtonSkeleton className="w-24" />
          <ButtonSkeleton className="w-36" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-card">
            <Skeleton className="h-5 w-24" />
            <FieldSkeleton />
            <Skeleton className="h-28 w-full" />
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
          </div>
          <div className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-card">
            <Skeleton className="h-5 w-28" />
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldSkeleton />
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-card">
            <Skeleton className="h-5 w-20" />
            <TextSkeleton className="w-full" />
            <TextSkeleton className="w-5/6" />
          </div>
          <div className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-card">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

export function ProductDetailSkeleton() {
  return (
    <LoadingRegion label="Loading product" className="space-y-6">
      <div className="flex flex-col gap-4 pb-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <TextSkeleton className="w-48" />
        </div>
        <div className="flex gap-2">
          <ButtonSkeleton className="w-32" />
          <ButtonSkeleton className="w-24" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        <div className="space-y-6">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function CategoriesSkeleton() {
  return (
    <LoadingRegion label="Loading categories" className="space-y-4">
      <div className="flex justify-end">
        <ButtonSkeleton className="w-36" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-card">
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <TextSkeleton className="w-32" />
              <TextSkeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
