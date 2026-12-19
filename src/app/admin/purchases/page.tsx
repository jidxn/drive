import type { Metadata } from "next";
import { Suspense } from "react";

import { PurchasesList } from "@/features/admin/purchases/client/purchases-list";
import { listPurchases } from "@/features/admin/purchases/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Purchases" };

export default function AdminPurchasesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Purchases</h1>
        <p className="mt-1 text-sm text-neutral">Supplier purchase orders and stock receipts.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <PurchasesSection />
      </Suspense>
    </div>
  );
}

async function PurchasesSection() {
  await requireStaffPage("/admin/purchases", "purchases.manage");
  const [purchases, settings] = await Promise.all([listPurchases(), getStoreSettings()]);
  return <PurchasesList purchases={purchases} currency={settings.currency} />;
}
