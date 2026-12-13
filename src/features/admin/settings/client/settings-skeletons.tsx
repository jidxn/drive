import { ButtonSkeleton, FieldSkeleton, LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";

export function FormSectionSkeleton({ fields, toggles = 0 }: { fields: number; toggles?: number }) {
  return (
    <LoadingRegion label="Loading settings" className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: fields }, (_, i) => (
          <FieldSkeleton key={i} />
        ))}
      </div>
      {toggles > 0 && (
        <div className="space-y-4">
          {Array.from({ length: toggles }, (_, i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="mt-0.5 size-4 shrink-0 rounded-[5px]" />
              <div className="space-y-1.5">
                <TextSkeleton className="w-36" />
                <TextSkeleton className="h-3 w-64" />
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="flex justify-end border-t border-border pt-5">
        <ButtonSkeleton className="w-36" />
      </div>
    </LoadingRegion>
  );
}

export function WorkshopSectionSkeleton() {
  return (
    <LoadingRegion label="Loading workshop settings" className="space-y-8">
      <Skeleton className="h-18 rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 5 }, (_, i) => (
          <FieldSkeleton key={i} />
        ))}
      </div>
      <div className="space-y-3">
        <TextSkeleton className="w-28" />
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 p-3">
              <TextSkeleton className="w-24" />
              <Skeleton className="h-10 w-28 rounded-full" />
              <Skeleton className="h-10 w-28 rounded-full" />
              <TextSkeleton className="ml-auto w-16" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end border-t border-border pt-5">
        <ButtonSkeleton className="w-36" />
      </div>
    </LoadingRegion>
  );
}
