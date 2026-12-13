import * as React from "react";

import { cn } from "@/shared/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-24 w-full resize-y rounded-md border border-input bg-surface px-4 py-3 text-base text-ink transition-[border-color,box-shadow] outline-none sm:text-sm",
        "focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/20",
        "placeholder:text-neutral disabled:cursor-not-allowed disabled:opacity-60",
        "aria-invalid:border-danger aria-invalid:ring-[3px] aria-invalid:ring-danger/15",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
