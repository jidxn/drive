import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

/*
 * Building blocks for loading states. House rule: section headings and
 * descriptions render normally (never skeleton); everything that depends on
 * fetched data is drawn with these, shaped and sized like the real thing.
 */

/** A form field: label bar above an input-sized block (matches FormField + Input, h-11). */
export function FieldSkeleton({ hint = false, className }: { hint?: boolean; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-11 w-full" />
      {hint && <Skeleton className="h-3 w-40" />}
    </div>
  );
}

const BUTTON_SIZES = {
  sm: "h-8 w-20",
  default: "h-10 w-40",
  lg: "h-12 w-48",
} as const;

/** A pill button (matches Button's heights per size). */
export function ButtonSkeleton({
  size = "default",
  className,
}: {
  size?: keyof typeof BUTTON_SIZES;
  className?: string;
}) {
  return <Skeleton className={cn("rounded-full", BUTTON_SIZES[size], className)} />;
}

/** One line of text. Default is body text (text-sm). */
export function TextSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("h-4 w-40", className)} />;
}

/** Small round badge, e.g. "This device" / "Fits your car". */
export function BadgeSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("h-5 w-20 rounded-full", className)} />;
}

/** Icon-sized square (size-5 by default). */
export function IconSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("size-5 shrink-0 rounded-sm", className)} />;
}

/** Wraps a loading block so assistive tech hears one "Loading" instead of empty shapes. */
export function LoadingRegion({
  label = "Loading",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className={className}>
      {children}
    </div>
  );
}
