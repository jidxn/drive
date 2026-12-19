import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PurchaseForm } from "@/features/admin/purchases/client/purchase-form";
import { getPurchaseFormOptions } from "@/features/admin/purchases/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "New purchase order" };

export default function NewPurchasePage({ searchParams }: { searchParams: Promise<{ supplierId?: string }> }) {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/purchases"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Purchases
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">New purchase order</h1>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <NewPurchaseSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewPurchaseSection({ searchParams }: { searchParams: Promise<{ supplierId?: string }> }) {
  await requireStaffPage("/admin/purchases/new", "purchases.manage");
  const [{ supplierId }, options, settings] = await Promise.all([
    searchParams,
    getPurchaseFormOptions(),
    getStoreSettings(),
  ]);
  return (
    <PurchaseForm
      suppliers={options.suppliers}
      products={options.products}
      currency={settings.currency}
      defaultSupplierId={supplierId}
    />
  );
}
