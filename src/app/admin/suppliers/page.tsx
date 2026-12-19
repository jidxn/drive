import type { Metadata } from "next";
import { Suspense } from "react";

import { requireStaffPage } from "@/shared/authz/session";
import { SuppliersManager } from "@/features/admin/suppliers/client/suppliers-manager";
import { listSuppliers } from "@/features/admin/suppliers/server/queries";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Suppliers" };

export default function AdminSuppliersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Suppliers</h1>
        <p className="mt-1 text-sm text-neutral">Parts distributors, wholesalers, and vendors.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <SuppliersSection />
      </Suspense>
    </div>
  );
}

async function SuppliersSection() {
  await requireStaffPage("/admin/suppliers", "suppliers.manage");
  const [suppliers, settings] = await Promise.all([listSuppliers(), getStoreSettings()]);
  return <SuppliersManager suppliers={suppliers} currency={settings.currency} />;
}
