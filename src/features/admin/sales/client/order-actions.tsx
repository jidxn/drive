"use client";

import { Ban, CheckCircle2, PackageCheck, PlayCircle, Truck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { cancelSale, updateSalePaymentInfo, updateSaleStatus } from "@/features/admin/sales/server/actions";
import {
  CREATE_SALE_PAYMENT_STATUSES,
  type PaymentStatus,
  type SaleStatus,
} from "@/features/admin/sales/server/schema";
import { FormField } from "@/shared/components/common/form-field";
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
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { majorToMinor, minorToMajor } from "@/shared/config/currencies";

type Step = { to: SaleStatus; label: string; icon: typeof CheckCircle2 };

function nextSteps(status: SaleStatus, fulfilment: string): Step[] {
  switch (status) {
    case "pending":
      return [{ to: "processing", label: "Start processing", icon: PlayCircle }];
    case "processing":
      return fulfilment === "delivery"
        ? [{ to: "shipped", label: "Mark shipped", icon: Truck }]
        : [{ to: "ready", label: "Ready for pickup", icon: PackageCheck }];
    case "ready":
    case "shipped":
      return [
        { to: "completed", label: fulfilment === "delivery" ? "Mark delivered" : "Mark collected", icon: CheckCircle2 },
      ];
    default:
      return [];
  }
}

export function FulfilmentActions({
  saleId,
  status,
  fulfilment,
}: {
  saleId: string;
  status: SaleStatus;
  fulfilment: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const steps = nextSteps(status, fulfilment);
  const closed = status === "cancelled" || status === "refunded" || status === "completed";

  if (closed) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {steps.map((s) => (
          <Button
            key={s.to}
            loading={pending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const r = await updateSaleStatus(saleId, s.to);
                if (!r.success) setError(r.error);
                router.refresh();
              });
            }}
          >
            <s.icon /> {s.label}
          </Button>
        ))}

        <Dialog open={cancelOpen} onOpenChange={(o) => !pending && setCancelOpen(o)}>
          <DialogTrigger asChild>
            <Button variant="ghost" className="text-danger hover:text-danger" disabled={pending}>
              <Ban /> Cancel order
            </Button>
          </DialogTrigger>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Cancel this order?</DialogTitle>
              <DialogDescription>
                Any reserved or sold stock will be returned to inventory. Paid orders keep their payment record so you
                can process a refund separately.
              </DialogDescription>
            </DialogHeader>
            {error && <Message variant="error">{error}</Message>}
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" disabled={pending}>
                  Keep order
                </Button>
              </DialogClose>
              <Button
                variant="destructive"
                loading={pending}
                onClick={() => {
                  setError(null);
                  startTransition(async () => {
                    const r = await cancelSale(saleId);
                    if (!r.success) {
                      setError(r.error);
                      return;
                    }
                    setCancelOpen(false);
                    router.refresh();
                  });
                }}
              >
                Cancel order
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      {error && !cancelOpen && <Message variant="error">{error}</Message>}
    </div>
  );
}

export function PaymentEditor({
  saleId,
  paymentStatus,
  balanceMinor,
  currency,
}: {
  saleId: string;
  paymentStatus: PaymentStatus;
  balanceMinor: number;
  currency: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<(typeof CREATE_SALE_PAYMENT_STATUSES)[number]>(
    (CREATE_SALE_PAYMENT_STATUSES as readonly string[]).includes(paymentStatus)
      ? (paymentStatus as (typeof CREATE_SALE_PAYMENT_STATUSES)[number])
      : "pending",
  );
  const [bal, setBal] = useState(String(minorToMajor(balanceMinor)));
  const [message, setMessage] = useState<{ variant: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  if (paymentStatus === "cancelled" || paymentStatus === "refunded") return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <FormField label="Payment status" htmlFor="pay-status">
          <NativeSelect
            id="pay-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="capitalize sm:w-44"
          >
            {CREATE_SALE_PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        {status !== "paid" && (
          <FormField label={`Balance due (${currency})`} htmlFor="pay-balance">
            <Input
              id="pay-balance"
              type="number"
              step="0.01"
              min={0}
              inputMode="decimal"
              value={bal}
              onChange={(e) => setBal(e.target.value)}
              wrapperClassName="sm:w-40"
            />
          </FormField>
        )}
        <Button
          variant="outline"
          loading={pending}
          onClick={() => {
            setMessage(null);
            const minor = status === "paid" ? 0 : majorToMinor(bal);
            if (!Number.isFinite(minor) || minor < 0) {
              setMessage({ variant: "error", text: "Enter a valid balance." });
              return;
            }
            startTransition(async () => {
              const r = await updateSalePaymentInfo(saleId, status, minor);
              if (!r.success) {
                setMessage({ variant: "error", text: r.error });
              } else {
                setMessage({ variant: "success", text: "Payment updated." });
                router.refresh();
              }
            });
          }}
        >
          Save payment
        </Button>
      </div>
      {message && <Message variant={message.variant}>{message.text}</Message>}
    </div>
  );
}
