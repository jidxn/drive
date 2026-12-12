import { Logo } from "@/shared/components/app/logo";
import { IconSkeleton, LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";

/** The admin frame while the staff check runs: fixed parts real, nav and user area as skeletons. */
export function AdminShellSkeleton() {
  return (
    <LoadingRegion label="Loading admin" className="flex min-h-dvh bg-surface">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border lg:flex">
        <div className="flex h-16 items-center px-5">
          <Logo height={28} />
        </div>
        <div className="flex flex-col gap-1 p-3">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex h-10 items-center gap-3 px-3">
              <IconSkeleton />
              <TextSkeleton className={i % 2 ? "w-28" : "w-20"} />
            </div>
          ))}
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-b border-border px-4 sm:px-6">
          <div className="lg:hidden">
            <Logo height={24} />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <Skeleton className="size-9 rounded-full" />
          </div>
        </header>
        <div className="mx-auto w-full max-w-6xl space-y-3 px-4 py-8 sm:px-6 sm:py-10">
          <Skeleton className="h-9 w-48" />
          <TextSkeleton className="w-72" />
        </div>
      </div>
    </LoadingRegion>
  );
}
