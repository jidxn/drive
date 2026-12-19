"use client";

import { PackageCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { PURCHASE_PAYMENT_STATUSES, PURCHASE_STATUSES } from "@/shared/db/schema/purchases";

import { deletePurchaseAction, updatePurchasePaymentStatusAction, updatePurchaseStatusAction } from "../server/actions";

export function PurchaseActions({
  id,
  purchaseStatus,
  paymentStatus,
  stockReceived,
}: {
  id: string;
  purchaseStatus: (typeof PURCHASE_STATUSES)[number];
  paymentStatus: (typeof PURCHASE_PAYMENT_STATUSES)[number];
  stockReceived: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  function setStatus(next: (typeof PURCHASE_STATUSES)[number]) {
    setError(null);
    startTransition(async () => {
      const res = await updatePurchaseStatusAction(id, next);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function setPayment(next: (typeof PURCHASE_PAYMENT_STATUSES)[number]) {
    setError(null);
    startTransition(async () => {
      const res = await updatePurchasePaymentStatusAction(id, next);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const res = await deletePurchaseAction(id);
      if (!res.ok) {
        setError(res.error);
        setConfirmDelete(false);
        return;
      }
      router.push("/admin/purchases");
    });
  }

  return (
    <div className="space-y-4">
      {error && <Message variant="error">{error}</Message>}

      {!stockReceived && purchaseStatus !== "cancelled" && (
        <Button type="button" className="w-full" loading={isPending} onClick={() => setStatus("received")}>
          <PackageCheck /> Mark received & add to stock
        </Button>
      )}

      <Field label="Order status">
        <NativeSelect
          value={purchaseStatus}
          disabled={isPending || stockReceived}
          onChange={(e) => setStatus(e.target.value as (typeof PURCHASE_STATUSES)[number])}
        >
          <option value="draft">Draft</option>
          <option value="ordered">Ordered</option>
          <option value="shipped">In transit</option>
          <option value="received">Received</option>
          <option value="cancelled">Cancelled</option>
        </NativeSelect>
      </Field>

      <Field label="Payment status">
        <NativeSelect
          value={paymentStatus}
          disabled={isPending}
          onChange={(e) => setPayment(e.target.value as (typeof PURCHASE_PAYMENT_STATUSES)[number])}
        >
          <option value="pending">Unpaid</option>
          <option value="partial">Part-paid</option>
          <option value="paid">Paid</option>
          <option value="overdue">Overdue</option>
          <option value="cancelled">Cancelled</option>
        </NativeSelect>
      </Field>

      {!stockReceived && (
        <Button
          type="button"
          variant="outline"
          className="w-full text-destructive"
          onClick={() => setConfirmDelete(true)}
        >
          <Trash2 /> Delete purchase order
        </Button>
      )}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete purchase order?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">This permanently removes the purchase order and its line items.</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" loading={isPending} onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
