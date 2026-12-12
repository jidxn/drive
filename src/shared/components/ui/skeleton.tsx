import { cn } from "@/shared/lib/utils";

/**
 * Loading placeholder with a shimmer wave (the `skeleton` utility in globals.css).
 * Size it with classes: `<Skeleton className="h-4 w-2/3" />`, `rounded-full` for avatars.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" aria-hidden="true" className={cn("skeleton rounded-md", className)} {...props} />;
}

export { Skeleton };
