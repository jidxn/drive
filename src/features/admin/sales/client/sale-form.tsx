"use client";

import { Minus, Plus, Receipt, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createSale } from "@/features/admin/sales/server/actions";
import { CREATE_SALE_PAYMENT_STATUSES, PAYMENT_METHODS } from "@/features/admin/sales/server/schema";
import { Panel } from "@/shared/components/admin/panel";
import { ProductPicker, type PickerProduct } from "@/shared/components/admin/product-picker";
import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { PageHeader, PageTitle } from "@/shared/components/common/page-header";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatMoney, majorToMinor, minorToMajor } from "@/shared/config/currencies";
import { cn } from "@/shared/lib/utils";

export type ProductOption = PickerProduct;
export type CustomerOption = { id: string; name: string; phone?: string | null };

type LineDraft = {
  key: string;
  productId: string;
  productName: string;
  productSku: string;
  productCode: string;
  quantity: number;
  unitPriceInput: string;
};

export function SaleForm({
  products,
  customers,
  currency,
  defaultDate,
}: {
  products: ProductOption[];
  customers: CustomerOption[];
  currency: string;
  defaultDate: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const [items, setItems] = useState<LineDraft[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("Walk-in customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [saleDate, setSaleDate] = useState(defaultDate);
  const [notes, setNotes] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<(typeof CREATE_SALE_PAYMENT_STATUSES)[number]>("paid");
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]>("cash");
  const [discountInput, setDiscountInput] = useState("0");
  const [balanceInput, setBalanceInput] = useState("");

  const money = (minor: number) => formatMoney(minor, currency);

  const subtotalMinor = items.reduce((s, i) => {
    const p = majorToMinor(i.unitPriceInput);
    return s + Math.max(0, i.quantity) * (Number.isFinite(p) && p > 0 ? p : 0);
  }, 0);
  const rawDiscount = majorToMinor(discountInput);
  const discountMinor = Number.isFinite(rawDiscount) && rawDiscount > 0 ? rawDiscount : 0;
  const totalMinor = Math.max(0, subtotalMinor - discountMinor);

  function addProduct(p: PickerProduct) {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === p.id);
      if (idx >= 0) {
        return prev.map((row, j) => (j === idx ? { ...row, quantity: row.quantity + 1 } : row));
      }
      return [
        ...prev,
        {
          key: crypto.randomUUID(),
          productId: p.id,
          productName: p.name,
          productSku: p.sku,
          productCode: p.code ?? "",
          quantity: 1,
          unitPriceInput: String(minorToMajor(p.sellingPriceMinor)),
        },
      ];
    });
  }

  function addCustom() {
    setItems((prev) => [
      ...prev,
      {
        key: crypto.randomUUID(),
        productId: "",
        productName: "",
        productSku: "CUSTOM",
        productCode: "",
        quantity: 1,
        unitPriceInput: "0",
      },
    ]);
  }

  function updateLine(key: string, patch: Partial<LineDraft>) {
    setItems((prev) => prev.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function removeLine(key: string) {
    setItems((prev) => prev.filter((row) => row.key !== key));
  }

  function pickCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((x) => x.id === id);
    setCustomerName(c ? c.name : "Walk-in customer");
    setCustomerPhone(c?.phone ?? "");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    if (items.length === 0) {
      setServerError("Add at least one item.");
      return;
    }

    const parsedItems = items.map((i) => ({
      productId: i.productId,
      productName: i.productName,
      productCode: i.productCode,
      productSku: i.productSku,
      quantity: i.quantity,
      unitPriceMinor: majorToMinor(i.unitPriceInput),
    }));

    if (parsedItems.some((i) => !Number.isFinite(i.unitPriceMinor) || i.unitPriceMinor < 0)) {
      setServerError("Enter valid prices for every line item.");
      return;
    }

    const rawBalance = balanceInput.trim() ? majorToMinor(balanceInput) : totalMinor;
    const balanceMinor =
      paymentStatus === "paid" ? 0 : Number.isFinite(rawBalance) ? Math.max(0, rawBalance) : totalMinor;

    startTransition(async () => {
      const r = await createSale({
        customerId,
        customerName,
        customerPhone,
        saleDate,
        paymentStatus,
        paymentMethod,
        balanceMinor,
        discountAmountMinor: discountMinor,
        notes,
        items: parsedItems,
      });
      if (!r.success) {
        setServerError(r.error);
        return;
      }
      router.push(`/admin/orders/${r.data.id}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-24 lg:pb-0" noValidate>
      <PageHeader>
        <PageTitle
          icon={Receipt}
          description="For sales made in the store, by phone or on the road. Stock is deducted immediately."
        >
          Record a sale
        </PageTitle>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <Panel
            title="Items"
            actions={
              <>
                <ProductPicker products={products} currency={currency} onSelect={addProduct} />
                <Button type="button" variant="ghost" onClick={addCustom}>
                  <Plus /> Custom item
                </Button>
              </>
            }
          >
            {items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-neutral">
                Add products from your catalog, or a custom line (e.g. labour).
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {items.map((item) => {
                  const custom = !item.productId;
                  const product = products.find((p) => p.id === item.productId);
                  const over = product && item.quantity > product.quantity;
                  return (
                    <li
                      key={item.key}
                      className="grid grid-cols-[1fr_auto] gap-3 py-3 sm:grid-cols-[1fr_120px_130px_auto] sm:items-center"
                    >
                      <div className="min-w-0">
                        {custom ? (
                          <Input
                            placeholder="Item description"
                            value={item.productName}
                            onChange={(e) => updateLine(item.key, { productName: e.target.value })}
                          />
                        ) : (
                          <>
                            <p className="truncate text-sm font-semibold text-ink">{item.productName}</p>
                            <p className={cn("font-mono text-xs", over ? "text-danger" : "text-neutral")}>
                              {item.productSku} · {product ? `${product.quantity} in stock` : ""}
                            </p>
                          </>
                        )}
                      </div>
                      <div className="row-start-2 flex h-11 items-center rounded-full border border-input px-1 sm:row-start-auto">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label="Decrease"
                          onClick={() => updateLine(item.key, { quantity: Math.max(1, item.quantity - 1) })}
                        >
                          <Minus />
                        </Button>
                        <input
                          aria-label="Quantity"
                          inputMode="numeric"
                          value={item.quantity}
                          onChange={(e) => updateLine(item.key, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                          className="w-full min-w-0 bg-transparent text-center text-sm font-bold text-ink outline-none"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label="Increase"
                          onClick={() => updateLine(item.key, { quantity: item.quantity + 1 })}
                        >
                          <Plus />
                        </Button>
                      </div>
                      <Input
                        aria-label={`Unit price (${currency})`}
                        type="number"
                        step="0.01"
                        min={0}
                        inputMode="decimal"
                        wrapperClassName="row-start-2 sm:row-start-auto"
                        value={item.unitPriceInput}
                        onChange={(e) => updateLine(item.key, { unitPriceInput: e.target.value })}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove item"
                        onClick={() => removeLine(item.key)}
                        className="row-start-1 justify-self-end sm:row-start-auto"
                      >
                        <Trash2 className="text-danger" />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Customer">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Existing customer" htmlFor="customerId">
                <NativeSelect id="customerId" value={customerId} onChange={(e) => pickCustomer(e.target.value)}>
                  <option value="">Walk-in / not listed</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.phone ? ` · ${c.phone}` : ""}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Name on receipt" htmlFor="customerName" required>
                <Input id="customerName" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
              </FormField>
              <FormField label="Phone" htmlFor="customerPhone">
                <Input
                  id="customerPhone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </FormField>
              <FormField label="Sale date" htmlFor="saleDate" required>
                <Input id="saleDate" type="date" value={saleDate} onChange={(e) => setSaleDate(e.target.value)} />
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="Notes" htmlFor="notes">
                  <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </FormField>
              </div>
            </div>
          </Panel>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Payment">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Status" htmlFor="paymentStatus">
                  <NativeSelect
                    id="paymentStatus"
                    className="capitalize"
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as typeof paymentStatus)}
                  >
                    {CREATE_SALE_PAYMENT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <FormField label="Method" htmlFor="paymentMethod">
                  <NativeSelect
                    id="paymentMethod"
                    className="capitalize"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m.replace("_", " ")}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
              </div>
              {paymentStatus !== "paid" && (
                <FormField label={`Balance due (${currency})`} htmlFor="balance">
                  <Input
                    id="balance"
                    type="number"
                    step="0.01"
                    min={0}
                    inputMode="decimal"
                    placeholder={String(minorToMajor(totalMinor))}
                    value={balanceInput}
                    onChange={(e) => setBalanceInput(e.target.value)}
                  />
                </FormField>
              )}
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
              <dl className="space-y-1.5 border-t border-border pt-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-neutral">Subtotal</dt>
                  <dd className="tabular-nums">{money(subtotalMinor)}</dd>
                </div>
                {discountMinor > 0 && (
                  <div className="flex justify-between text-success">
                    <dt>Discount</dt>
                    <dd className="tabular-nums">−{money(discountMinor)}</dd>
                  </div>
                )}
                <div className="flex justify-between pt-1 text-lg font-extrabold text-ink">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{money(totalMinor)}</dd>
                </div>
              </dl>
              {serverError && <Message variant="error">{serverError}</Message>}
              <Button type="submit" size="lg" className="hidden w-full lg:inline-flex" loading={isPending}>
                Record sale
              </Button>
            </div>
          </Panel>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border bg-surface/90 p-3 backdrop-blur-xl lg:hidden">
        <Button asChild variant="outline">
          <Link href="/admin/orders">Cancel</Link>
        </Button>
        <Button type="submit" className="flex-1" loading={isPending}>
          Record · {money(totalMinor)}
        </Button>
      </div>
    </form>
  );
}
