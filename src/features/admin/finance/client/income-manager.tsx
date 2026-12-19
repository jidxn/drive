"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { DataList, type DataColumn } from "@/shared/components/admin/data-list";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Input } from "@/shared/components/ui/input";
import { Message } from "@/shared/components/common/message";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatMoney, majorToMinor } from "@/shared/config/currencies";

import { createIncomeAction, deleteIncomeAction } from "../server/actions";

type IncomeRow = {
  id: string;
  source: string;
  description: string | null;
  amountMinor: number;
  incomeDate: Date;
};

export function IncomeManager({
  rows,
  currency,
  canManage,
}: {
  rows: IncomeRow[];
  currency: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<IncomeRow | null>(null);
  const [source, setSource] = useState("");
  const [description, setDescription] = useState("");
  const [amountMajor, setAmountMajor] = useState("");
  const [incomeDate, setIncomeDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createIncomeAction({
        source,
        description,
        amountMinor: majorToMinor(Number(amountMajor) || 0),
        incomeDate,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSource("");
      setDescription("");
      setAmountMajor("");
      setOpen(false);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteIncomeAction(deleteTarget.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDeleteTarget(null);
      router.refresh();
    });
  }

  const columns: DataColumn<IncomeRow>[] = [
    {
      key: "date",
      header: "Date",
      sortValue: (r) => new Date(r.incomeDate).getTime(),
      cell: (r) =>
        new Date(r.incomeDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
    },
    {
      key: "source",
      header: "Source",
      sortValue: (r) => r.source.toLowerCase(),
      cell: (r) => (
        <div>
          <p className="font-semibold text-ink">{r.source}</p>
          {r.description && <p className="text-xs text-neutral">{r.description}</p>}
        </div>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      sortValue: (r) => r.amountMinor,
      cell: (r) => (
        <span className="font-semibold text-success tabular-nums">+{formatMoney(r.amountMinor, currency)}</span>
      ),
    },
  ];

  return (
    <>
      <DataList
        rows={rows}
        getRowId={(r) => r.id}
        columns={columns}
        searchText={(r) => `${r.source} ${r.description ?? ""}`}
        searchPlaceholder="Search source or description…"
        defaultSort={{ key: "date", dir: "desc" }}
        toolbar={
          canManage ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus /> Record income
            </Button>
          ) : undefined
        }
        rowActions={
          canManage
            ? (r) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-neutral hover:text-destructive"
                  onClick={() => setDeleteTarget(r)}
                  aria-label="Delete income"
                >
                  <Trash2 className="size-4" />
                </Button>
              )
            : undefined
        }
        mobile={(r) => ({
          title: r.source,
          subtitle: r.description ?? new Date(r.incomeDate).toLocaleDateString("en-GB"),
          value: `+${formatMoney(r.amountMinor, currency)}`,
        })}
        empty={{
          title: "No other income recorded",
          description: "Record non-sale revenue such as rebates, service fees, or refunds received.",
          action: canManage ? (
            <Button onClick={() => setOpen(true)}>
              <Plus /> Record income
            </Button>
          ) : undefined,
        }}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record income</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <Message variant="error">{error}</Message>}
            <Field label="Source" required>
              <Input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Supplier rebate"
                required
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Amount (${currency})`} required>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amountMajor}
                  onChange={(e) => setAmountMajor(e.target.value)}
                  required
                />
              </Field>
              <Field label="Date" required>
                <Input type="date" value={incomeDate} onChange={(e) => setIncomeDate(e.target.value)} required />
              </Field>
            </div>
            <Field label="Description">
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                Save income
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete income entry?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">Remove &ldquo;{deleteTarget?.source}&rdquo; from the ledger?</p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" loading={isPending} onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
