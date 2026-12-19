import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { InvoiceActions } from "@/features/admin/finance/client/invoice-actions";
import { getInvoiceById } from "@/features/admin/finance/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Invoice" };

export default function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <InvoiceDetailSection params={params} />
    </Suspense>
  );
}

async function InvoiceDetailSection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { permissions } = await requireStaffPage(`/admin/finance/invoices/${id}`, "finance.view");
  const [inv, settings] = await Promise.all([getInvoiceById(id), getStoreSettings()]);
  if (!inv) notFound();

  const currency = settings.currency;

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <Link
          href="/admin/finance/invoices"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Invoices
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] print:block">
        <Card className="print:border-0 print:shadow-none">
          <CardContent className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
              <div>
                <p className="text-xl font-extrabold tracking-tight text-ink">{settings.name}</p>
                {settings.address && <p className="mt-1 text-xs text-neutral">{settings.address}</p>}
                {(settings.phone || settings.email) && (
                  <p className="text-xs text-neutral">{[settings.phone, settings.email].filter(Boolean).join(" · ")}</p>
                )}
              </div>
              <div className="text-right">
                <p className="font-mono text-lg font-bold text-ink">{inv.invoiceNumber}</p>
                <div className="mt-1 flex justify-end print:hidden">
                  <StatusBadge kind="invoice" value={inv.status} />
                </div>
                <p className="mt-2 text-xs text-neutral">
                  Issued{" "}
                  {new Date(inv.issueDate).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>
                {inv.dueDate && (
                  <p className="text-xs text-neutral">
                    Due{" "}
                    {new Date(inv.dueDate).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wide text-neutral uppercase">Bill to</p>
              <p className="mt-1 font-semibold text-ink">{inv.customerName}</p>
              {inv.customerEmail && <p className="text-sm text-neutral">{inv.customerEmail}</p>}
              {inv.customerPhone && <p className="text-sm text-neutral">{inv.customerPhone}</p>}
              {inv.sale && (
                <p className="mt-1 text-xs text-neutral print:hidden">
                  Linked order:{" "}
                  <Link
                    href={`/admin/orders/${inv.sale.id}`}
                    className="font-mono font-semibold text-primary hover:underline"
                  >
                    {inv.sale.saleNumber}
                  </Link>
                </p>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-y border-border text-xs text-neutral">
                  <tr>
                    <th className="py-2.5 text-left font-semibold">Description</th>
                    <th className="py-2.5 text-right font-semibold">Qty</th>
                    <th className="py-2.5 text-right font-semibold">Unit price</th>
                    <th className="py-2.5 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {inv.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 font-medium text-ink">{item.description}</td>
                      <td className="py-3 text-right tabular-nums">{item.quantity}</td>
                      <td className="py-3 text-right tabular-nums">{formatMoney(item.unitPriceMinor, currency)}</td>
                      <td className="py-3 text-right font-semibold text-ink tabular-nums">
                        {formatMoney(item.subtotalMinor, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ml-auto max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-neutral">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatMoney(inv.subtotalMinor, currency)}</span>
              </div>
              {inv.discountAmountMinor > 0 && (
                <div className="flex justify-between text-neutral">
                  <span>Discount</span>
                  <span className="tabular-nums">−{formatMoney(inv.discountAmountMinor, currency)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-border pt-2 text-base font-bold text-ink">
                <span>Total</span>
                <span className="tabular-nums">{formatMoney(inv.totalAmountMinor, currency)}</span>
              </div>
            </div>

            {inv.notes && (
              <div className="border-t border-border pt-4 text-xs text-neutral">
                <p className="font-semibold text-ink">Notes</p>
                <p className="mt-1 whitespace-pre-line">{inv.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit print:hidden">
          <CardHeader>
            <CardTitle>Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <InvoiceActions
              id={inv.id}
              status={inv.status}
              canManage={permissions.has("finance.manage")}
              hasEmail={Boolean(inv.customerEmail)}
              hasPhone={Boolean(inv.customerPhone)}
              sentViaEmail={inv.sentViaEmail}
              sentViaWhatsapp={inv.sentViaWhatsapp}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
