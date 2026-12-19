import { formatMoney } from "@/shared/config/currencies";
import { cn } from "@/shared/lib/utils";

export function Price({
  amountMinor,
  compareAtMinor,
  currency,
  className,
  size = "md",
}: {
  amountMinor: number;
  compareAtMinor?: number | null;
  currency: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const onSale = compareAtMinor != null && compareAtMinor > amountMinor;
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      <span
        className={cn(
          "font-extrabold tracking-tight text-ink tabular-nums",
          size === "sm" && "text-base",
          size === "md" && "text-lg sm:text-xl",
          size === "lg" && "text-3xl sm:text-4xl",
        )}
      >
        {formatMoney(amountMinor, currency)}
      </span>
      {onSale && <s className="text-sm text-neutral tabular-nums">{formatMoney(compareAtMinor, currency)}</s>}
    </span>
  );
}
