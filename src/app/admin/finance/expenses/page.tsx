import type { Metadata } from "next";
import { Suspense } from "react";

import { ExpensesManager } from "@/features/admin/finance/client/expenses-manager";
import { listExpenses } from "@/features/admin/finance/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Expenses" };

export default function AdminExpensesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
      <ExpensesSection />
    </Suspense>
  );
}

async function ExpensesSection() {
  const { permissions } = await requireStaffPage("/admin/finance/expenses", "finance.view");
  const [rows, settings] = await Promise.all([listExpenses(), getStoreSettings()]);
  return <ExpensesManager rows={rows} currency={settings.currency} canManage={permissions.has("finance.manage")} />;
}
