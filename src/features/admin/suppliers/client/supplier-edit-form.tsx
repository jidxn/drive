"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Input } from "@/shared/components/ui/input";
import { Message } from "@/shared/components/common/message";
import { Textarea } from "@/shared/components/ui/textarea";

import { deleteSupplierAction, updateSupplierAction } from "../server/actions";

type Props = {
  supplier: {
    id: string;
    companyName: string;
    contactName: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    address: string | null;
    notes: string | null;
  };
};

export function SupplierEditForm({ supplier }: Props) {
  const router = useRouter();
  const [companyName, setCompanyName] = useState(supplier.companyName);
  const [contactName, setContactName] = useState(supplier.contactName ?? "");
  const [phone, setPhone] = useState(supplier.phone ?? "");
  const [email, setEmail] = useState(supplier.email ?? "");
  const [website, setWebsite] = useState(supplier.website ?? "");
  const [address, setAddress] = useState(supplier.address ?? "");
  const [notes, setNotes] = useState(supplier.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await updateSupplierAction(supplier.id, {
        companyName,
        contactName,
        phone,
        email,
        website,
        address,
        notes,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const res = await deleteSupplierAction(supplier.id);
      if (!res.ok) {
        setError(res.error);
        setConfirmDelete(false);
        return;
      }
      router.push("/admin/suppliers");
    });
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Message variant="error">{error}</Message>}
        {saved && <Message variant="success">Supplier saved.</Message>}
        <Field label="Company name" required>
          <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact person">
            <Input value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Website">
            <Input value={website} onChange={(e) => setWebsite(e.target.value)} />
          </Field>
        </div>
        <Field label="Address">
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </Field>
        <Field label="Notes">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <Button type="button" variant="outline" className="text-destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2 /> Delete supplier
          </Button>
          <Button type="submit" loading={isPending}>
            Save changes
          </Button>
        </div>
      </form>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete supplier?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-neutral">
            Remove <strong className="text-ink">{supplier.companyName}</strong>? Existing purchase orders keep the
            supplier name snapshot.
          </p>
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
    </>
  );
}
