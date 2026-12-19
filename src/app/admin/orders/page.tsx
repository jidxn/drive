import { Plus, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { OrdersList } from "@/features/admin/sales/client/orders-list";
import { OrdersListSkeleton } from "@/features/admin/sales/client/orders-skeletons";
import { listSalesWithCounts } from "@/features/admin/sales/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Stat, StatGrid } from "@/shared/components/admin/panel";
import { PageAction, PageHeader, PageTitle } from "@/shared/components/common/page-header";
import { Button } from "@/shared/components/ui/button";
import { formatMoney } from "@/shared/config/currencies";
import { todayIn, zonedToUtc } from "@/shared/lib/zoned-time";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Orders" };

export default function OrdersPage() {
  return (
    <div className="space-y-6">
      <PageHeader>
        <PageTitle icon={ShoppingBag} description="Online orders and in-store sales in one place.">
          Orders
        </PageTitle>
        <Suspense fallback={null}>
          <OrdersHeaderAction />
        </Suspense>
      </PageHeader>

      <Suspense fallback={<OrdersListSkeleton />}>
        <OrdersSection />
      </Suspense>
    </div>
  );
}

async function OrdersHeaderAction() {
  const staff = await requireStaffPage("/admin/orders", "orders.read");
  if (!staff.permissions.has("orders.manage")) return null;
  return (
    <PageAction>
      <Button asChild>
        <Link href="/admin/orders/new">
          <Plus /> Record sale
        </Link>
      </Button>
    </PageAction>
  );
}

async function OrdersSection() {
  await requireStaffPage("/admin/orders", "orders.read");
  const [s, rows] = await Promise.all([getStoreSettingsUncached(), listSalesWithCounts()]);
  const startOfToday = zonedToUtc(todayIn(s.timezone), "00:00", s.timezone);

  const live = rows.filter((r) => r.status !== "cancelled" && r.status !== "refunded");
  const toFulfil = live.filter((r) => ["processing", "ready", "shipped"].includes(r.status)).length;
  const unpaid = live.filter((r) => ["pending", "partial", "overdue"].includes(r.paymentStatus));
  const today = live.filter((r) => r.createdAt >= startOfToday && r.paymentStatus === "paid");
  const money = (minor: number) => formatMoney(minor, s.currency);

  return (
    <div className="space-y-6">
      <StatGrid>
        <Stat
          label="To fulfil"
          value={toFulfil}
          tone={toFulfil ? "warning" : undefined}
          hint="Paid, not yet completed"
        />
        <Stat
          label="Awaiting payment"
          value={unpaid.length}
          hint={`${money(unpaid.reduce((a, r) => a + r.balanceMinor, 0))} outstanding`}
        />
        <Stat
          label="Paid today"
          value={money(today.reduce((a, r) => a + r.totalAmountMinor, 0))}
          hint={`${today.length} order${today.length === 1 ? "" : "s"}`}
        />
        <Stat label="All orders" value={rows.length.toLocaleString()} />
      </StatGrid>

      <OrdersList currency={s.currency} orders={rows.map((r) => ({ ...r, saleDate: r.saleDate.toISOString() }))} />
    </div>
  );
}
