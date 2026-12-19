import type { Metadata } from "next";
import { Suspense } from "react";

import { CustomersManager } from "@/features/admin/customers/client/customers-manager";
import { listCustomers } from "@/features/admin/customers/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Customers" };

export default function AdminCustomersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Customers</h1>
        <p className="mt-1 text-sm text-neutral">Storefront buyers, walk-in clients, and workshop customers.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <CustomersSection />
      </Suspense>
    </div>
  );
}

async function CustomersSection() {
  await requireStaffPage("/admin/customers", "customers.manage");
  const [customers, settings] = await Promise.all([listCustomers(), getStoreSettings()]);
  return <CustomersManager customers={customers} currency={settings.currency} />;
}
