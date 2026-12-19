import { ArrowLeft, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { requireStaffPage } from "@/shared/authz/session";
import { SupplierEditForm } from "@/features/admin/suppliers/client/supplier-edit-form";
import { getSupplierById } from "@/features/admin/suppliers/server/queries";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Supplier" };

export default function AdminSupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <SupplierDetailSection params={params} />
    </Suspense>
  );
}

async function SupplierDetailSection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaffPage(`/admin/suppliers/${id}`, "suppliers.manage");
  const [data, settings] = await Promise.all([getSupplierById(id), getStoreSettings()]);
  if (!data) notFound();

  const { supplier, purchases } = data;
  const currency = settings.currency;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/suppliers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Suppliers
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">{supplier.companyName}</h1>
            <p className="mt-0.5 text-sm text-neutral">{purchases.length} purchase orders</p>
          </div>
          <Button asChild size="sm">
            <Link href={`/admin/purchases/new?supplierId=${supplier.id}`}>
              <Plus /> New purchase order
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Supplier details</CardTitle>
          </CardHeader>
          <CardContent>
            <SupplierEditForm supplier={supplier} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Purchase orders ({purchases.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {purchases.length === 0 ? (
              <p className="text-sm text-neutral">No purchase orders placed with this supplier yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {purchases.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <Link
                        href={`/admin/purchases/${p.id}`}
                        className="font-mono text-sm font-semibold text-ink hover:text-primary"
                      >
                        {p.purchaseNumber}
                      </Link>
                      <p className="text-xs text-neutral">
                        {new Date(p.purchaseDate).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge kind="purchase" value={p.purchaseStatus} />
                      <span className="text-sm font-semibold text-ink tabular-nums">
                        {formatMoney(p.totalAmountMinor, currency)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
