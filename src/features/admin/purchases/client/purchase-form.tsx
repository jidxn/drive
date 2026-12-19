"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { ProductPicker, type PickerProduct } from "@/shared/components/admin/product-picker";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { FormField as Field } from "@/shared/components/common/form-field";
import { Input } from "@/shared/components/ui/input";
import { Message } from "@/shared/components/common/message";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatMoney, majorToMinor, minorToMajor } from "@/shared/config/currencies";
import { PURCHASE_PAYMENT_STATUSES, PURCHASE_STATUSES } from "@/shared/db/schema/purchases";

import { createPurchaseAction } from "../server/actions";

type SupplierOption = { id: string; companyName: string };

type LineItem = {
  key: string;
  productId: string | null;
  productName: string;
  productCode: string | null;
  productSku: string;
  quantity: number;
  unitCostMajor: string;
};

export function PurchaseForm({
  suppliers,
  products,
  currency,
  defaultSupplierId,
}: {
  suppliers: SupplierOption[];
  products: PickerProduct[];
  currency: string;
  defaultSupplierId?: string;
}) {
  const router = useRouter();
  const initialSupplier = suppliers.find((s) => s.id === defaultSupplierId);
  const [supplierId, setSupplierId] = useState(initialSupplier?.id ?? "");
  const [supplierName, setSupplierName] = useState(initialSupplier?.companyName ?? "");
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [eta, setEta] = useState("");
  const [purchaseStatus, setPurchaseStatus] = useState<(typeof PURCHASE_STATUSES)[number]>("ordered");
  const [paymentStatus, setPaymentStatus] = useState<(typeof PURCHASE_PAYMENT_STATUSES)[number]>("pending");
  const [shippingMajor, setShippingMajor] = useState("0");
  const [discountMajor, setDiscountMajor] = useState("0");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSupplierSelect(id: string) {
    setSupplierId(id);
    const match = suppliers.find((s) => s.id === id);
    if (match) setSupplierName(match.companyName);
  }

  function addProduct(p: PickerProduct) {
    setItems((prev) => [
      ...prev,
      {
        key: `${p.id}-${Date.now()}`,
        productId: p.id,
        productName: p.name,
        productCode: p.code,
        productSku: p.sku,
        quantity: 1,
        unitCostMajor: String(minorToMajor(p.costPriceMinor)),
      },
    ]);
  }

  function updateItem(key: string, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((it) => (it.key === key ? { ...it, ...patch } : it)));
  }

  function removeItem(key: string) {
    setItems((prev) => prev.filter((it) => it.key !== key));
  }

  const itemsSubtotalMinor = items.reduce((sum, it) => {
    const cost = majorToMinor(Number(it.unitCostMajor) || 0);
    return sum + cost * Math.max(1, it.quantity);
  }, 0);
  const shippingCostMinor = majorToMinor(Number(shippingMajor) || 0);
  const discountAmountMinor = majorToMinor(Number(discountMajor) || 0);
  const totalMinor = Math.max(0, itemsSubtotalMinor + shippingCostMinor - discountAmountMinor);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError("Add at least one product to the purchase order.");
      return;
    }
    startTransition(async () => {
      const res = await createPurchaseAction({
        supplierId: supplierId || null,
        supplierName,
        purchaseDate,
        eta: eta || null,
        shippingCostMinor,
        discountAmountMinor,
        purchaseStatus,
        paymentStatus,
        notes,
        items: items.map((it) => ({
          productId: it.productId,
          productName: it.productName,
          productCode: it.productCode,
          productSku: it.productSku,
          quantity: it.quantity,
          unitCostMinor: majorToMinor(Number(it.unitCostMajor) || 0),
        })),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(`/admin/purchases/${res.data!.id}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="space-y-6">
        {error && <Message variant="error">{error}</Message>}
        <Card>
          <CardHeader>
            <CardTitle>Supplier & dates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Saved supplier">
                <NativeSelect value={supplierId} onChange={(e) => handleSupplierSelect(e.target.value)}>
                  <option value="">Custom / one-off supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.companyName}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Supplier name" required>
                <Input
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="Accra Auto Parts Ltd"
                  required
                />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Purchase date" required>
                <Input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} required />
              </Field>
              <Field label="Estimated arrival (ETA)">
                <Input type="date" value={eta} onChange={(e) => setEta(e.target.value)} />
              </Field>
            </div>
            <Field label="Notes">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Reference number, delivery instructions…"
              />
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Line items</CardTitle>
            <ProductPicker
              products={products}
              currency={currency}
              priceField="costPriceMinor"
              onSelect={addProduct}
              excludeIds={items.map((i) => i.productId).filter((id): id is string => !!id)}
            />
          </CardHeader>
          <CardContent>
            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral">
                Pick products from your catalog to add to this PO.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {items.map((it) => {
                  const unitMinor = majorToMinor(Number(it.unitCostMajor) || 0);
                  return (
                    <div key={it.key} className="grid items-center gap-3 py-3 sm:grid-cols-[1fr_90px_130px_110px_auto]">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{it.productName}</p>
                        <p className="font-mono text-xs text-neutral">{it.productSku}</p>
                      </div>
                      <Input
                        type="number"
                        min={1}
                        value={it.quantity}
                        onChange={(e) => updateItem(it.key, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                        aria-label="Quantity"
                      />
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={it.unitCostMajor}
                        onChange={(e) => updateItem(it.key, { unitCostMajor: e.target.value })}
                        aria-label={`Unit cost (${currency})`}
                      />
                      <p className="text-right text-sm font-semibold text-ink tabular-nums">
                        {formatMoney(unitMinor * it.quantity, currency)}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-neutral hover:text-destructive"
                        onClick={() => removeItem(it.key)}
                        aria-label="Remove item"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Status & totals</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label="Order status"
              hint={purchaseStatus === "received" ? "Stock will be added to inventory immediately." : undefined}
            >
              <NativeSelect
                value={purchaseStatus}
                onChange={(e) => setPurchaseStatus(e.target.value as (typeof PURCHASE_STATUSES)[number])}
              >
                <option value="draft">Draft</option>
                <option value="ordered">Ordered</option>
                <option value="shipped">In transit</option>
                <option value="received">Received (add stock now)</option>
              </NativeSelect>
            </Field>
            <Field label="Payment status">
              <NativeSelect
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as (typeof PURCHASE_PAYMENT_STATUSES)[number])}
              >
                <option value="pending">Unpaid</option>
                <option value="partial">Part-paid</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
              </NativeSelect>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={`Shipping (${currency})`}>
                <Input
                  type="number"
                  step="0.01"
                  min={0}
                  value={shippingMajor}
                  onChange={(e) => setShippingMajor(e.target.value)}
                />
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
            </div>
            <div className="space-y-1.5 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-neutral">
                <span>Items subtotal</span>
                <span className="tabular-nums">{formatMoney(itemsSubtotalMinor, currency)}</span>
              </div>
              {shippingCostMinor > 0 && (
                <div className="flex justify-between text-neutral">
                  <span>Shipping</span>
                  <span className="tabular-nums">{formatMoney(shippingCostMinor, currency)}</span>
                </div>
              )}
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
              Create purchase order
            </Button>
          </CardContent>
        </Card>
      </div>
    </form>
  );
}
