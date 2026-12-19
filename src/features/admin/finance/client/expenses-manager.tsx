"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { DataList, type DataColumn } from "@/shared/components/admin/data-list";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Input } from "@/shared/components/ui/input";
import { Message } from "@/shared/components/common/message";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { formatMoney, majorToMinor } from "@/shared/config/currencies";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/shared/db/schema/ledger";

import { createExpenseAction, deleteExpenseAction } from "../server/actions";

const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  tax: "Tax",
  bills: "Bills & utilities",
  salaries: "Salaries",
  rent: "Rent",
  marketing: "Marketing",
  other: "Other",
};

type ExpenseRow = {
  id: string;
  category: ExpenseCategory;
  description: string;
  amountMinor: number;
  expenseDate: Date;
};

export function ExpensesManager({
  rows,
  currency,
  canManage,
}: {
  rows: ExpenseRow[];
  currency: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseRow | null>(null);
  const [category, setCategory] = useState<ExpenseCategory>("bills");
  const [description, setDescription] = useState("");
  const [amountMajor, setAmountMajor] = useState("");
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createExpenseAction({
        category,
        description,
        amountMinor: majorToMinor(Number(amountMajor) || 0),
        expenseDate,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDescription("");
      setAmountMajor("");
      setOpen(false);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteExpenseAction(deleteTarget.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDeleteTarget(null);
      router.refresh();
    });
  }

  const columns: DataColumn<ExpenseRow>[] = [
    {
      key: "date",
      header: "Date",
      sortValue: (r) => new Date(r.expenseDate).getTime(),
      cell: (r) =>
        new Date(r.expenseDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
    },
    {
      key: "category",
      header: "Category",
      sortValue: (r) => r.category,
      cell: (r) => <Badge variant="secondary">{CATEGORY_LABEL[r.category]}</Badge>,
    },
    {
      key: "description",
      header: "Description",
      cell: (r) => <span className="font-medium text-ink">{r.description}</span>,
    },
    {
      key: "amount",
      header: "Amount",
      align: "right",
      sortValue: (r) => r.amountMinor,
      cell: (r) => (
        <span className="font-semibold text-destructive tabular-nums">−{formatMoney(r.amountMinor, currency)}</span>
      ),
    },
  ];

  return (
    <>
      <DataList
        rows={rows}
        getRowId={(r) => r.id}
        columns={columns}
        searchText={(r) => `${r.description} ${CATEGORY_LABEL[r.category]}`}
        searchPlaceholder="Search description or category…"
        filters={EXPENSE_CATEGORIES.map((c) => ({
          key: c,
          label: CATEGORY_LABEL[c],
          predicate: (r: ExpenseRow) => r.category === c,
        }))}
        defaultSort={{ key: "date", dir: "desc" }}
        toolbar={
          canManage ? (
            <Button size="sm" onClick={() => setOpen(true)}>
              <Plus /> Record expense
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
                  aria-label="Delete expense"
                >
                  <Trash2 className="size-4" />
                </Button>
              )
            : undefined
        }
        mobile={(r) => ({
          title: r.description,
          subtitle: new Date(r.expenseDate).toLocaleDateString("en-GB"),
          value: `−${formatMoney(r.amountMinor, currency)}`,
          badge: <Badge variant="secondary">{CATEGORY_LABEL[r.category]}</Badge>,
        })}
        empty={{
          title: "No expenses recorded",
          description: "Track operating costs like rent, utilities, salaries, marketing, and taxes.",
          action: canManage ? (
            <Button onClick={() => setOpen(true)}>
              <Plus /> Record expense
            </Button>
          ) : undefined,
        }}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record expense</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <Message variant="error">{error}</Message>}
            <Field label="Category">
              <NativeSelect value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Description" required>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Shop electricity bill"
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
                <Input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} required />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                Save expense
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete expense?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">Remove &ldquo;{deleteTarget?.description}&rdquo; from the ledger?</p>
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
