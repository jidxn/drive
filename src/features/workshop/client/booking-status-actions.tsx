"use client";

import { Ban, CheckCircle2, LogIn, PlayCircle, RotateCcw, UserX, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setBookingStatus } from "@/features/workshop/server/actions";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import type { BOOKING_STATUSES } from "@/shared/db/schema/services";

type Status = (typeof BOOKING_STATUSES)[number];

const ACTIONS: Record<
  Status,
  Array<{ to: Status; label: string; icon: typeof CheckCircle2; variant?: "default" | "outline" | "ghost" }>
> = {
  requested: [
    { to: "confirmed", label: "Confirm", icon: CheckCircle2 },
    { to: "cancelled", label: "Cancel", icon: XCircle, variant: "ghost" },
  ],
  confirmed: [
    { to: "checked_in", label: "Check in", icon: LogIn },
    { to: "no_show", label: "No-show", icon: UserX, variant: "ghost" },
    { to: "cancelled", label: "Cancel", icon: Ban, variant: "ghost" },
  ],
  checked_in: [
    { to: "in_progress", label: "Start work", icon: PlayCircle },
    { to: "cancelled", label: "Cancel", icon: Ban, variant: "ghost" },
  ],
  in_progress: [{ to: "completed", label: "Complete", icon: CheckCircle2 }],
  completed: [],
  cancelled: [{ to: "confirmed", label: "Re-open", icon: RotateCcw, variant: "outline" }],
  no_show: [{ to: "confirmed", label: "Re-open", icon: RotateCcw, variant: "outline" }],
};

export function BookingStatusActions({
  bookingId,
  status,
  size = "sm",
}: {
  bookingId: string;
  status: Status;
  size?: "sm" | "default";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [activeTo, setActiveTo] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const actions = ACTIONS[status];
  if (actions.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {actions.map((a) => (
          <Button
            key={a.to}
            size={size}
            variant={a.variant ?? "default"}
            disabled={pending}
            loading={pending && activeTo === a.to}
            className={a.to === "cancelled" || a.to === "no_show" ? "text-danger hover:text-danger" : undefined}
            onClick={() => {
              setError(null);
              setActiveTo(a.to);
              startTransition(async () => {
                const r = await setBookingStatus(bookingId, a.to);
                if (!r.success) setError(r.error);
                setActiveTo(null);
                router.refresh();
              });
            }}
          >
            <a.icon /> {a.label}
          </Button>
        ))}
      </div>
      {error && <Message variant="error">{error}</Message>}
    </div>
  );
}
