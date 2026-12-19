import { LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";

import { Container } from "./section";

export function ProductGridSkeleton({ count = 8, cols = "xl:grid-cols-4" }: { count?: number; cols?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 ${cols}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-xl border border-border bg-card p-3 shadow-card">
          <Skeleton className="aspect-[4/3] w-full rounded-lg" />
          <TextSkeleton className="h-3 w-20" />
          <TextSkeleton className="w-5/6" />
          <TextSkeleton className="h-5 w-24" />
        </div>
      ))}
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <LoadingRegion label="Loading catalog">
      <Container className="py-8 sm:py-12">
        <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-9 w-56" />
            <TextSkeleton className="w-80" />
          </div>
          <Skeleton className="h-36 w-full rounded-xl lg:max-w-md" />
        </div>
        <div className="flex gap-10">
          <div className="hidden w-64 shrink-0 space-y-6 lg:block">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-44 w-full rounded-xl" />
          </div>
          <div className="min-w-0 flex-1 space-y-6">
            <div className="flex justify-between">
              <TextSkeleton className="w-24" />
              <Skeleton className="h-9 w-40 rounded-full" />
            </div>
            <ProductGridSkeleton count={6} cols="xl:grid-cols-3" />
          </div>
        </div>
      </Container>
    </LoadingRegion>
  );
}

export function StorefrontProductSkeleton() {
  return (
    <LoadingRegion label="Loading product">
      <Container className="py-6 sm:py-10">
        <TextSkeleton className="mb-6 w-48" />
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-6">
            <div className="space-y-3">
              <TextSkeleton className="w-40" />
              <Skeleton className="h-10 w-5/6" />
            </div>
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        </div>
      </Container>
    </LoadingRegion>
  );
}
