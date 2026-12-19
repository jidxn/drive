import type { Metadata } from "next";
import { Suspense } from "react";

import { listProductOptions } from "@/features/admin/products/server/queries";
import { SaleFormSkeleton } from "@/features/admin/sales/client/orders-skeletons";
import { SaleForm } from "@/features/admin/sales/client/sale-form";
import { listCustomerOptions } from "@/features/admin/sales/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { BackLink } from "@/shared/components/admin/panel";
import { todayIn } from "@/shared/lib/zoned-time";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Record sale" };

export default function NewOrderPage() {
  return (
    <div className="space-y-6">
      <BackLink href="/admin/orders">Orders</BackLink>
      <Suspense fallback={<SaleFormSkeleton />}>
        <NewOrderSection />
      </Suspense>
    </div>
  );
}

async function NewOrderSection() {
  await requireStaffPage("/admin/orders/new", "orders.manage");
  const [settings, products, customers] = await Promise.all([
    getStoreSettingsUncached(),
    listProductOptions(),
    listCustomerOptions(),
  ]);

  return (
    <SaleForm
      products={products}
      customers={customers}
      currency={settings.currency}
      defaultDate={todayIn(settings.timezone)}
    />
  );
}
