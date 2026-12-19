import type { Metadata } from "next";
import { Suspense } from "react";

import { CouponsManager } from "@/features/admin/coupons/client/coupons-manager";
import { listCoupons } from "@/features/admin/coupons/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Coupons" };

export default function AdminCouponsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-80 rounded-xl" />}>
      <CouponsSection />
    </Suspense>
  );
}

async function CouponsSection() {
  const { permissions } = await requireStaffPage("/admin/finance/coupons", "finance.view");
  const [coupons, settings] = await Promise.all([listCoupons(), getStoreSettings()]);
  return (
    <CouponsManager coupons={coupons} currency={settings.currency} canManage={permissions.has("finance.manage")} />
  );
}
