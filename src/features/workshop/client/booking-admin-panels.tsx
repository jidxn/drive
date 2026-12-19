"use client";

import { CalendarClock, Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { getAvailableSlots, rescheduleBooking, updateBookingNotes } from "@/features/workshop/server/actions";
import type { DayAvailability } from "@/features/workshop/server/availability";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";
import { cn } from "@/shared/lib/utils";

export function ReschedulePanel({
  bookingId,
  serviceIds,
  currentStart,
}: {
  bookingId: string;
  serviceIds: string[];
  currentStart: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [day, setDay] = useState<DayAvailability | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ variant: "error" | "success"; text: string } | null>(null);
  const [loading, startLoad] = useTransition();
  const [saving, startSave] = useTransition();

  function load(d: string) {
    setDate(d);
    setPicked(null);
    setDay(null);
    setMsg(null);
    if (d) startLoad(async () => setDay(await getAvailableSlots(d, serviceIds, true)));
  }

  return (
    <div className="space-y-4">
      <input
        type="date"
        aria-label="New date"
        value={date}
        onChange={(e) => load(e.target.value)}
        className="h-11 w-full rounded-md border border-input bg-surface px-4 text-sm text-ink outline-none focus-visible:border-primary"
      />
      {loading && (
        <p className="flex items-center gap-2 text-sm text-neutral">
          <Loader className="size-4 animate-spin" /> Checking…
        </p>
      )}
      {day && !day.open && <p className="text-sm text-neutral">{day.reason}</p>}
      {day?.open && (
        <div className="grid grid-cols-4 gap-1.5">
          {day.slots.map((s) => (
            <button
              key={s.start}
              type="button"
              disabled={!s.available || s.start === currentStart}
              onClick={() => setPicked(s.start)}
              className={cn(
                "h-9 cursor-pointer rounded-full border text-xs font-semibold tabular-nums disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-2 disabled:text-neutral/50",
                picked === s.start
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border hover:border-primary",
              )}
            >
              {s.time}
            </button>
          ))}
        </div>
      )}
      {msg && <Message variant={msg.variant}>{msg.text}</Message>}
      <Button
        className="w-full"
        disabled={!picked}
        loading={saving}
        onClick={() => {
          setMsg(null);
          startSave(async () => {
            const r = await rescheduleBooking(bookingId, picked!);
            if (!r.success) {
              setMsg({ variant: "error", text: r.error });
              return;
            }
            setMsg({ variant: "success", text: "Booking moved." });
            setPicked(null);
            setDay(null);
            setDate("");
            router.refresh();
          });
        }}
      >
        <CalendarClock /> Move booking
      </Button>
    </div>
  );
}

export function NotesPanel({ bookingId, initial }: { bookingId: string; initial: string }) {
  const router = useRouter();
  const [notes, setNotes] = useState(initial);
  const [msg, setMsg] = useState<{ variant: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <Textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Visible to staff only" />
      {msg && <Message variant={msg.variant}>{msg.text}</Message>}
      <Button
        variant="outline"
        size="sm"
        disabled={notes === initial}
        loading={pending}
        onClick={() => {
          setMsg(null);
          startTransition(async () => {
            const r = await updateBookingNotes(bookingId, notes);
            if (!r.success) setMsg({ variant: "error", text: r.error });
            else setMsg({ variant: "success", text: "Notes saved." });
            router.refresh();
          });
        }}
      >
        Save notes
      </Button>
    </div>
  );
}
