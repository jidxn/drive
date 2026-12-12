import { type ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { CircleCheck, CircleAlert, TriangleAlert, Info } from "lucide-react";

import { cn } from "@/shared/lib/utils";

const messageVariants = cva("flex items-start gap-2 rounded-md border p-2 text-sm font-medium shadow-xs", {
  variants: {
    variant: {
      success: "border-success/30 bg-success/10 text-success",
      error: "border-danger/30 bg-danger/10 text-danger",
      invalid: "mt-1 gap-1 border-none p-0 text-sm text-danger",
      warning: "border-warning/30 bg-warning/10 text-warning",
      info: "border-info/30 bg-info/10 text-info",
    },
  },
  defaultVariants: {
    variant: "invalid",
  },
});

const ICON_MAP = {
  success: CircleCheck,
  error: CircleAlert,
  invalid: CircleAlert,
  warning: TriangleAlert,
  info: Info,
} as const;

export function Message({
  variant = "invalid",
  className,
  children,
  role,
}: {
  variant?: VariantProps<typeof messageVariants>["variant"];
  className?: string;
  children: ReactNode;
  /** Pass "alert" for errors that appear after a user action, so screen readers announce them. */
  role?: "alert" | "status";
}) {
  const Icon = ICON_MAP[variant ?? "invalid"];

  return (
    <div role={role} className={cn(messageVariants({ variant }), className)}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="flex-1">{children}</div>
    </div>
  );
}
