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
import { formatMoney } from "@/shared/config/currencies";

import { createSupplierAction, deleteSupplierAction } from "../server/actions";
import type { SupplierListItem } from "../server/queries";

export function SuppliersManager({ suppliers, currency }: { suppliers: SupplierListItem[]; currency: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SupplierListItem | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function resetForm() {
    setCompanyName("");
    setContactName("");
    setPhone("");
    setEmail("");
    setWebsite("");
    setAddress("");
    setNotes("");
    setError(null);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createSupplierAction({ companyName, contactName, phone, email, website, address, notes });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      resetForm();
      setOpen(false);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteSupplierAction(deleteTarget.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDeleteTarget(null);
      router.refresh();
    });
  }

  const columns: DataColumn<SupplierListItem>[] = [
    {
      key: "company",
      header: "Company",
      sortValue: (s) => s.companyName.toLowerCase(),
      cell: (s) => (
        <div>
          <p className="font-semibold text-ink">{s.companyName}</p>
          {s.contactName && <p className="text-xs text-neutral">{s.contactName}</p>}
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      cell: (s) => (
        <div className="text-xs text-neutral">
          {s.phone && <p className="text-ink">{s.phone}</p>}
          {s.email && <p>{s.email}</p>}
          {!s.phone && !s.email && "—"}
        </div>
      ),
    },
    {
      key: "purchases",
      header: "POs",
      align: "right",
      sortValue: (s) => s.purchaseCount,
      cell: (s) => <span className="tabular-nums">{s.purchaseCount}</span>,
    },
    {
      key: "spend",
      header: "Total spend",
      align: "right",
      sortValue: (s) => s.totalSpendMinor,
      cell: (s) => (
        <span className="font-semibold text-ink tabular-nums">{formatMoney(s.totalSpendMinor, currency)}</span>
      ),
    },
  ];

  return (
    <>
      <DataList
        rows={suppliers}
        getRowId={(s) => s.id}
        columns={columns}
        rowHref={(s) => `/admin/suppliers/${s.id}`}
        searchText={(s) => `${s.companyName} ${s.contactName ?? ""} ${s.email ?? ""} ${s.phone ?? ""}`}
        searchPlaceholder="Search company, contact, phone…"
        defaultSort={{ key: "company", dir: "asc" }}
        toolbar={
          <Button
            size="sm"
            onClick={() => {
              resetForm();
              setOpen(true);
            }}
          >
            <Plus /> Add supplier
          </Button>
        }
        rowActions={(s) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-neutral hover:text-destructive"
            onClick={() => setDeleteTarget(s)}
            aria-label={`Delete ${s.companyName}`}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
        mobile={(s) => ({
          title: s.companyName,
          subtitle: [s.contactName, s.phone, s.email].filter(Boolean).join(" · ") || "No contact info",
          value: formatMoney(s.totalSpendMinor, currency),
          footer: <span className="text-xs text-neutral">{s.purchaseCount} purchase orders</span>,
        })}
        empty={{
          title: "No suppliers yet",
          description: "Add your parts distributors and vendors to track purchase orders.",
          action: (
            <Button
              onClick={() => {
                resetForm();
                setOpen(true);
              }}
            >
              <Plus /> Add supplier
            </Button>
          ),
        }}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add supplier</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <Message variant="error">{error}</Message>}
            <Field label="Company name" required>
              <Input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Accra Auto Parts Ltd"
                required
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Contact person">
                <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Ama Osei" />
              </Field>
              <Field label="Phone">
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+233 24 000 0000" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="sales@supplier.com"
                />
              </Field>
              <Field label="Website">
                <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://…" />
              </Field>
            </div>
            <Field label="Address">
              <Input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Industrial Area, Accra"
              />
            </Field>
            <Field label="Notes">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                Save supplier
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete supplier?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">
            Remove <strong className="text-ink">{deleteTarget?.companyName}</strong>? Existing purchase orders keep the
            supplier name snapshot.
          </p>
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
