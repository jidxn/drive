"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { updateSale } from "@/features/admin/sales/server/actions";
import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Textarea } from "@/shared/components/ui/textarea";
import { majorToMinor, minorToMajor } from "@/shared/config/currencies";

import type { CustomerOption } from "./sale-form";

export function SaleEditForm({
  saleId,
  customers,
  currency,
  defaultValues,
}: {
  saleId: string;
  customers: CustomerOption[];
  currency: string;
  defaultValues: {
    customerId: string;
    customerName: string;
    saleDate: string;
    discountAmountMinor: number;
    notes: string;
  };
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const [customerId, setCustomerId] = useState(defaultValues.customerId);
  const [customerName, setCustomerName] = useState(defaultValues.customerName);
  const [saleDate, setSaleDate] = useState(defaultValues.saleDate);
  const [discountInput, setDiscountInput] = useState(String(minorToMajor(defaultValues.discountAmountMinor)));
  const [notes, setNotes] = useState(defaultValues.notes);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    const discountAmountMinor = majorToMinor(discountInput);
    if (!Number.isFinite(discountAmountMinor) || discountAmountMinor < 0) {
      setServerError("Enter a valid discount amount.");
      return;
    }
    startTransition(async () => {
      const r = await updateSale(saleId, {
        customerId,
        customerName,
        saleDate,
        discountAmountMinor,
        notes,
      });
      if (!r.success) {
        setServerError(r.error);
        return;
      }
      router.push(`/admin/orders/${saleId}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Customer record" htmlFor="customerId">
          <NativeSelect
            id="customerId"
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              const c = customers.find((x) => x.id === e.target.value);
              if (c) setCustomerName(c.name);
            }}
          >
            <option value="">Walk-in / not listed</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Customer name" htmlFor="customerName" required>
          <Input id="customerName" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
        </FormField>
        <FormField label="Sale date" htmlFor="saleDate" required>
          <Input id="saleDate" type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
        </FormField>
        <FormField label={`Discount (${currency})`} htmlFor="discountAmount">
          <Input
            id="discountAmount"
            type="number"
            step="0.01"
            min={0}
            inputMode="decimal"
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
          />
        </FormField>
        <div className="sm:col-span-2">
          <FormField label="Notes" htmlFor="notes">
            <Textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>
        </div>
      </div>
      {serverError && <Message variant="error">{serverError}</Message>}
      <div className="flex justify-end gap-2 border-t border-border pt-5">
        <Button asChild variant="outline">
          <Link href={`/admin/orders/${saleId}`}>Cancel</Link>
        </Button>
        <Button type="submit" loading={isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
