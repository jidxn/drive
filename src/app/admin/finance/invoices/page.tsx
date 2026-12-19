import type { Metadata } from "next";
import { Suspense } from "react";

import { InvoicesList } from "@/features/admin/finance/client/invoices-list";
import { listInvoices } from "@/features/admin/finance/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Invoices" };

export default function AdminInvoicesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
      <InvoicesSection />
    </Suspense>
  );
}

async function InvoicesSection() {
  const { permissions } = await requireStaffPage("/admin/finance/invoices", "finance.view");
  const [invoices, settings] = await Promise.all([listInvoices(), getStoreSettings()]);
  return (
    <InvoicesList invoices={invoices} currency={settings.currency} canManage={permissions.has("finance.manage")} />
  );
}
