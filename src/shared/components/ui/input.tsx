import * as React from "react";

import { cn } from "@/shared/lib/utils";

type InputProps = React.ComponentProps<"input"> & {
  icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  /** Classes for the outer wrapper (e.g. grid placement). */
  wrapperClassName?: string;
};

// React 19: `ref` is a regular prop, so no forwardRef needed.
function Input({ className, type = "text", icon: Icon, iconClassName, wrapperClassName, ...props }: InputProps) {
  return (
    <div className={cn("relative w-full", wrapperClassName)}>
      {Icon && (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          <Icon className={cn("size-4 text-neutral", iconClassName)} />
        </div>
      )}

      <input
        type={type}
        data-slot="input"
        className={cn(
          "flex h-11 w-full rounded-md border border-input bg-surface px-4 py-2 text-base text-ink transition-[border-color,box-shadow] outline-none sm:text-sm",
          "focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20",
          "placeholder:text-neutral disabled:cursor-not-allowed disabled:opacity-60",
          "aria-invalid:border-danger aria-invalid:ring-[3px] aria-invalid:ring-danger/15",
          Icon && "pl-10",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export { Input };
