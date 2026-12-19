"use client";

import { Printer, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { NativeSelect } from "@/shared/components/ui/native-select";
import type { InvoiceStatus } from "@/shared/db/schema/invoices";

import { deleteInvoiceAction, updateInvoiceStatusAction } from "../server/actions";

export function InvoiceActions({ id, status, canManage }: { id: string; status: InvoiceStatus; canManage: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  function setStatus(next: InvoiceStatus) {
    setError(null);
    startTransition(async () => {
      const res = await updateInvoiceStatusAction(id, next);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.refresh();
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const res = await deleteInvoiceAction(id);
      if (!res.ok) {
        setError(res.error);
        setConfirmDelete(false);
        return;
      }
      router.push("/admin/finance/invoices");
    });
  }

  return (
    <div className="space-y-4 print:hidden">
      {error && <Message variant="error">{error}</Message>}

      <Button type="button" variant="outline" className="w-full" onClick={() => window.print()}>
        <Printer /> Print / Save PDF
      </Button>

      {canManage && (
        <>
          <Field label="Invoice status">
            <NativeSelect
              value={status}
              disabled={isPending}
              onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
            >
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="void">Void</option>
            </NativeSelect>
          </Field>

          <Button
            type="button"
            variant="outline"
            className="w-full text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 /> Delete invoice
          </Button>
        </>
      )}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete invoice?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">This permanently deletes the invoice and its line items.</p>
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
