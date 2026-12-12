import { ChevronDown } from "lucide-react";
import * as React from "react";

import { cn } from "@/shared/lib/utils";

/**
 * Native <select> styled like Input. Native keeps keyboard, screen-reader and
 * mobile pickers working for free; use it for simple choices.
 */
function NativeSelect({
  className,
  wrapperClassName,
  size = "default",
  ...props
}: Omit<React.ComponentProps<"select">, "size"> & { wrapperClassName?: string; size?: "default" | "sm" }) {
  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      <select
        data-slot="select"
        className={cn(
          "w-full appearance-none rounded-md border border-input bg-surface pr-10 pl-4 text-base text-ink transition-[border-color,box-shadow] outline-none sm:text-sm",
          size === "sm" ? "h-9" : "h-11",
          "focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20",
          "disabled:cursor-not-allowed disabled:opacity-60",
          className,
        )}
        {...props}
      />
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-neutral" />
    </div>
  );
}

export { NativeSelect };
