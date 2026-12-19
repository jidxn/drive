import type { Metadata } from "next";
import { Suspense } from "react";

import { IncomeManager } from "@/features/admin/finance/client/income-manager";
import { listIncome } from "@/features/admin/finance/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Income" };

export default function AdminIncomePage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
      <IncomeSection />
    </Suspense>
  );
}

async function IncomeSection() {
  const { permissions } = await requireStaffPage("/admin/finance/income", "finance.view");
  const [rows, settings] = await Promise.all([listIncome(), getStoreSettings()]);
  return <IncomeManager rows={rows} currency={settings.currency} canManage={permissions.has("finance.manage")} />;
}
