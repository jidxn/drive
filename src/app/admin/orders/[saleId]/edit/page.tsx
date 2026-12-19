import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SaleEditForm } from "@/features/admin/sales/client/sale-edit-form";
import { getSaleById, listCustomerOptions } from "@/features/admin/sales/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { BackLink, Panel } from "@/shared/components/admin/panel";
import { PageHeader, PageTitle } from "@/shared/components/common/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Edit order" };

export default function EditOrderPage({ params }: { params: Promise<{ saleId: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      }
    >
      <EditOrderSection params={params} />
    </Suspense>
  );
}

async function EditOrderSection({ params }: { params: Promise<{ saleId: string }> }) {
  const { saleId } = await params;
  await requireStaffPage(`/admin/orders/${saleId}/edit`, "orders.manage");
  const [settings, sale, customers] = await Promise.all([
    getStoreSettingsUncached(),
    getSaleById(saleId),
    listCustomerOptions(),
  ]);
  if (!sale) notFound();

  return (
    <div className="space-y-6">
      <BackLink href={`/admin/orders/${sale.id}`}>Order {sale.saleNumber}</BackLink>
      <PageHeader>
        <PageTitle description="Line items are locked after creation because stock has already moved.">
          Edit {sale.saleNumber}
        </PageTitle>
      </PageHeader>
      <Panel>
        <SaleEditForm
          saleId={sale.id}
          customers={customers}
          currency={settings.currency}
          defaultValues={{
            customerId: sale.customerId ?? "",
            customerName: sale.customerName,
            saleDate: sale.saleDate.toISOString().slice(0, 10),
            discountAmountMinor: sale.discountAmountMinor,
            notes: sale.notes ?? "",
          }}
        />
      </Panel>
    </div>
  );
}
