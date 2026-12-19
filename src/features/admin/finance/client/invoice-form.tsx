"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Input } from "@/shared/components/ui/input";
import { Message } from "@/shared/components/common/message";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatMoney, majorToMinor, minorToMajor } from "@/shared/config/currencies";
import type { InvoiceStatus } from "@/shared/db/schema/invoices";

import { createInvoiceAction } from "../server/actions";

type CustomerOption = { id: string; name: string; email: string | null; phone: string | null };

type SourceSale = {
  id: string;
  saleNumber: string;
  customerId: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string | null;
  discountAmountMinor: number;
  items: { productName: string; quantity: number; unitPriceMinor: number }[];
};

type Line = { key: string; description: string; quantity: number; unitPriceMajor: string };

export function InvoiceForm({
  customers,
  sourceSale,
  currency,
}: {
  customers: CustomerOption[];
  sourceSale: SourceSale | null;
  currency: string;
}) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(sourceSale?.customerId ?? "");
  const [customerName, setCustomerName] = useState(sourceSale?.customerName ?? "");
  const [customerEmail, setCustomerEmail] = useState(sourceSale?.customerEmail ?? "");
  const [customerPhone, setCustomerPhone] = useState(sourceSale?.customerPhone ?? "");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<InvoiceStatus>("draft");
  const [discountMajor, setDiscountMajor] = useState(
    sourceSale ? String(minorToMajor(sourceSale.discountAmountMinor)) : "0",
  );
  const [notes, setNotes] = useState(sourceSale ? `Invoice for order ${sourceSale.saleNumber}` : "");
  const [items, setItems] = useState<Line[]>(() =>
    sourceSale && sourceSale.items.length > 0
      ? sourceSale.items.map((it, idx) => ({
          key: `sale-${idx}`,
          description: it.productName,
          quantity: it.quantity,
          unitPriceMajor: String(minorToMajor(it.unitPriceMinor)),
        }))
      : [{ key: "line-0", description: "", quantity: 1, unitPriceMajor: "0" }],
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCustomerSelect(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    if (c) {
      setCustomerName(c.name);
      setCustomerEmail(c.email ?? "");
      setCustomerPhone(c.phone ?? "");
    }
  }

  function addLine() {
    setItems((prev) => [...prev, { key: `line-${Date.now()}`, description: "", quantity: 1, unitPriceMajor: "0" }]);
  }

  function updateLine(key: string, patch: Partial<Line>) {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  }

  function removeLine(key: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.key !== key) : prev));
  }

  const subtotalMinor = items.reduce(
    (sum, it) => sum + majorToMinor(Number(it.unitPriceMajor) || 0) * Math.max(1, it.quantity),
    0,
  );
  const discountAmountMinor = majorToMinor(Number(discountMajor) || 0);
  const totalMinor = Math.max(0, subtotalMinor - discountAmountMinor);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createInvoiceAction({
        saleId: sourceSale?.id ?? null,
        customerId: customerId || null,
        customerName,
        customerEmail,
        customerPhone,
        issueDate,
        dueDate: dueDate || null,
        discountAmountMinor,
        status,
        notes,
        items: items.map((it) => ({
          description: it.description,
          quantity: it.quantity,
          unitPriceMinor: majorToMinor(Number(it.unitPriceMajor) || 0),
        })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(`/admin/finance/invoices/${res.data!.id}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        {error && <Message variant="error">{error}</Message>}
        <Card>
          <CardHeader>
            <CardTitle>Bill to</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Saved customer">
                <NativeSelect value={customerId} onChange={(e) => handleCustomerSelect(e.target.value)}>
                  <option value="">Custom customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Customer name" required>
                <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email">
                <Input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
              </Field>
              <Field label="Phone">
                <Input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Line items</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addLine}>
              <Plus /> Add line
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {items.map((it) => {
              const unitMinor = majorToMinor(Number(it.unitPriceMajor) || 0);
              return (
                <div key={it.key} className="grid items-center gap-2 sm:grid-cols-[1fr_80px_120px_100px_auto]">
                  <Input
                    value={it.description}
                    onChange={(e) => updateLine(it.key, { description: e.target.value })}
                    placeholder="Part or service description"
                    required
                  />
                  <Input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) => updateLine(it.key, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                    aria-label="Quantity"
                  />
                  <Input
                    type="number"
                    step="0.01"
                    min={0}
                    value={it.unitPriceMajor}
                    onChange={(e) => updateLine(it.key, { unitPriceMajor: e.target.value })}
                    aria-label={`Unit price (${currency})`}
                  />
                  <p className="text-right text-sm font-semibold text-ink tabular-nums">
                    {formatMoney(unitMinor * it.quantity, currency)}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 text-neutral hover:text-destructive"
                    disabled={items.length === 1}
                    onClick={() => removeLine(it.key)}
                    aria-label="Remove line"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Invoice settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Issue date" required>
              <Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} required />
            </Field>
            <Field label="Due date">
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Field>
          </div>
          <Field label="Status">
            <NativeSelect value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)}>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
            </NativeSelect>
          </Field>
          <Field label={`Discount (${currency})`}>
            <Input
              type="number"
              step="0.01"
              min={0}
              value={discountMajor}
              onChange={(e) => setDiscountMajor(e.target.value)}
            />
          </Field>
          <Field label="Notes">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Payment terms, bank details…"
            />
          </Field>

          <div className="space-y-1.5 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-neutral">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatMoney(subtotalMinor, currency)}</span>
            </div>
            {discountAmountMinor > 0 && (
              <div className="flex justify-between text-neutral">
                <span>Discount</span>
                <span className="tabular-nums">−{formatMoney(discountAmountMinor, currency)}</span>
              </div>
            )}
            <div className="flex justify-between pt-2 text-base font-bold text-ink">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(totalMinor, currency)}</span>
            </div>
          </div>

          <Button type="submit" className="w-full" loading={isPending}>
            Create invoice
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
