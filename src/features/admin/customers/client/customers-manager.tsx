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
import { Textarea } from "@/shared/components/ui/textarea";
import { formatMoney } from "@/shared/config/currencies";

import { createCustomerAction, deleteCustomerAction } from "../server/actions";
import type { CustomerListItem } from "../server/queries";

export function CustomersManager({ customers, currency }: { customers: CustomerListItem[]; currency: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CustomerListItem | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [customerType, setCustomerType] = useState<"individual" | "business">("individual");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function resetForm() {
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCity("");
    setCustomerType("individual");
    setNotes("");
    setError(null);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createCustomerAction({ name, email, phone, address, city, customerType, notes });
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
      const res = await deleteCustomerAction(deleteTarget.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setDeleteTarget(null);
      router.refresh();
    });
  }

  const columns: DataColumn<CustomerListItem>[] = [
    {
      key: "name",
      header: "Customer",
      sortValue: (c) => c.name.toLowerCase(),
      cell: (c) => (
        <div>
          <span className="font-semibold text-ink">{c.name}</span>
          {c.hasAccount && (
            <Badge variant="outline" className="ml-2 text-[10px]">
              Account
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      cell: (c) => (
        <div className="text-xs text-neutral">
          {c.phone && <p className="text-ink">{c.phone}</p>}
          {c.email && <p>{c.email}</p>}
          {!c.phone && !c.email && "—"}
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortValue: (c) => c.customerType,
      cell: (c) => (
        <Badge variant={c.customerType === "business" ? "default" : "secondary"}>
          {c.customerType === "business" ? "Business" : "Individual"}
        </Badge>
      ),
    },
    {
      key: "orders",
      header: "Orders",
      align: "right",
      sortValue: (c) => c.orderCount,
      cell: (c) => <span className="tabular-nums">{c.orderCount}</span>,
    },
    {
      key: "spent",
      header: "Paid total",
      align: "right",
      sortValue: (c) => c.totalSpentMinor,
      cell: (c) => (
        <span className="font-semibold text-ink tabular-nums">{formatMoney(c.totalSpentMinor, currency)}</span>
      ),
    },
  ];

  return (
    <>
      <DataList
        rows={customers}
        getRowId={(c) => c.id}
        columns={columns}
        rowHref={(c) => `/admin/customers/${c.id}`}
        searchText={(c) => `${c.name} ${c.email ?? ""} ${c.phone ?? ""} ${c.city ?? ""}`}
        searchPlaceholder="Search name, email, phone, city…"
        filters={[
          { key: "individual", label: "Individual", predicate: (c) => c.customerType === "individual" },
          { key: "business", label: "Business", predicate: (c) => c.customerType === "business" },
          { key: "account", label: "Has account", predicate: (c) => c.hasAccount },
        ]}
        defaultSort={{ key: "spent", dir: "desc" }}
        toolbar={
          <Button
            size="sm"
            onClick={() => {
              resetForm();
              setOpen(true);
            }}
          >
            <Plus /> Add customer
          </Button>
        }
        rowActions={(c) => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 text-neutral hover:text-destructive"
            onClick={() => setDeleteTarget(c)}
            aria-label={`Delete ${c.name}`}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
        mobile={(c) => ({
          title: c.name,
          subtitle: [c.phone, c.email].filter(Boolean).join(" · ") || "No contact info",
          value: formatMoney(c.totalSpentMinor, currency),
          badge: (
            <Badge variant={c.customerType === "business" ? "default" : "secondary"}>
              {c.customerType === "business" ? "Business" : "Individual"}
            </Badge>
          ),
          footer: <span className="text-xs text-neutral">{c.orderCount} orders</span>,
        })}
        empty={{
          title: "No customers yet",
          description: "Customers are added automatically on checkout or booking, or you can add one manually.",
          action: (
            <Button
              onClick={() => {
                resetForm();
                setOpen(true);
              }}
            >
              <Plus /> Add customer
            </Button>
          ),
        }}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add customer</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {error && <Message variant="error">{error}</Message>}
            <Field label="Name" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Kwame Mensah" required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone">
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+233 24 000 0000" />
              </Field>
              <Field label="Email">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kwame@example.com"
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Customer type">
                <NativeSelect
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as "individual" | "business")}
                >
                  <option value="individual">Individual</option>
                  <option value="business">Business</option>
                </NativeSelect>
              </Field>
              <Field label="City">
                <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Accra" />
              </Field>
            </div>
            <Field label="Address">
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address" />
            </Field>
            <Field label="Notes">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Optional notes…"
              />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                Save customer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete customer?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">
            Remove <strong className="text-ink">{deleteTarget?.name}</strong> from the customer list? Existing orders
            and bookings keep their customer snapshot.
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
