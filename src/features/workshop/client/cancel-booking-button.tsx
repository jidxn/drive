"use client";

import { XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { cancelMyBooking } from "@/features/workshop/server/actions";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";

export function CancelBookingButton({ bookingNumber, token }: { bookingNumber: string; token: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="text-danger hover:text-danger">
          <XCircle /> Cancel booking
        </Button>
      </DialogTrigger>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Cancel this booking?</DialogTitle>
          <DialogDescription>Your time slot will be released for other customers.</DialogDescription>
        </DialogHeader>
        {error && <Message variant="error">{error}</Message>}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={pending}>
              Keep booking
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            loading={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const r = await cancelMyBooking(bookingNumber, token);
                if (!r.success) {
                  setError(r.error);
                  return;
                }
                setOpen(false);
                router.refresh();
              });
            }}
          >
            Cancel booking
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
