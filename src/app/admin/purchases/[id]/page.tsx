import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PurchaseActions } from "@/features/admin/purchases/client/purchase-actions";
import { getPurchaseById } from "@/features/admin/purchases/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Purchase order" };

export default function PurchaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <PurchaseDetailSection params={params} />
    </Suspense>
  );
}

async function PurchaseDetailSection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaffPage(`/admin/purchases/${id}`, "purchases.manage");
  const [po, settings] = await Promise.all([getPurchaseById(id), getStoreSettings()]);
  if (!po) notFound();

  const currency = settings.currency;
  const itemsSubtotal = po.items.reduce((s, i) => s + i.subtotalMinor, 0);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/purchases"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Purchases
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-mono text-2xl font-bold tracking-tight text-ink">{po.purchaseNumber}</h1>
            <p className="mt-0.5 text-sm text-neutral">
              {po.supplierId ? (
                <Link href={`/admin/suppliers/${po.supplierId}`} className="font-medium text-ink hover:text-primary">
                  {po.supplierName}
                </Link>
              ) : (
                po.supplierName
              )}{" "}
              · Ordered{" "}
              {new Date(po.purchaseDate).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge kind="purchase" value={po.purchaseStatus} />
            <StatusBadge kind="payment" value={po.paymentStatus} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Items ({po.items.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {po.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    {item.productId ? (
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="font-semibold text-ink hover:text-primary"
                      >
                        {item.productName}
                      </Link>
                    ) : (
                      <p className="font-semibold text-ink">{item.productName}</p>
                    )}
                    <p className="font-mono text-xs text-neutral">
                      {item.productSku} · {item.quantity} × {formatMoney(item.unitCostMinor, currency)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-ink tabular-nums">
                    {formatMoney(item.subtotalMinor, currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
              <div className="flex justify-between text-neutral">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMoney(itemsSubtotal, currency)}</span>
              </div>
              {po.shippingCostMinor > 0 && (
                <div className="flex justify-between text-neutral">
                  <span>Shipping</span>
                  <span className="tabular-nums">{formatMoney(po.shippingCostMinor, currency)}</span>
                </div>
              )}
              {po.discountAmountMinor > 0 && (
                <div className="flex justify-between text-neutral">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatMoney(po.discountAmountMinor, currency)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-base font-bold text-ink">
                <span>Total</span>
                <span className="tabular-nums">{formatMoney(po.totalAmountMinor, currency)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Manage order</CardTitle>
            </CardHeader>
            <CardContent>
              <PurchaseActions
                id={po.id}
                purchaseStatus={po.purchaseStatus}
                paymentStatus={po.paymentStatus}
                stockReceived={!!po.stockReceivedAt}
              />
            </CardContent>
          </Card>

          {(po.eta || po.deliveryDate || po.notes) && (
            <Card>
              <CardHeader>
                <CardTitle>Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {po.eta && (
                  <div className="flex justify-between">
                    <span className="text-neutral">ETA</span>
                    <span className="text-ink">
                      {new Date(po.eta).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                )}
                {po.deliveryDate && (
                  <div className="flex justify-between">
                    <span className="text-neutral">Received</span>
                    <span className="text-ink">
                      {new Date(po.deliveryDate).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                )}
                {po.notes && <p className="pt-2 text-neutral">{po.notes}</p>}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
