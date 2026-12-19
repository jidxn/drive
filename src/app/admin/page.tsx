import { AlertTriangle, ArrowRight, Calendar, Package, Plus, ShoppingBag, TrendingUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getAdminDashboardMetrics } from "@/features/admin/reports/server/queries";
import { BOOKING_STATUS_META } from "@/features/workshop/status";
import { requireStaffPage } from "@/shared/authz/session";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { formatInZone } from "@/shared/lib/zoned-time";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: { absolute: "Overview · MAXDRIVE Admin" } };

export default function AdminOverviewPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Overview</h1>
          <p className="mt-1 text-sm text-neutral">Live snapshot of sales, inventory, and workshop appointments.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/bookings/new">
              <Plus /> New booking
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/orders/new">
              <Plus /> Record sale
            </Link>
          </Button>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-28 rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-80 rounded-xl" />
          </div>
        }
      >
        <DashboardSection />
      </Suspense>
    </div>
  );
}

async function DashboardSection() {
  const staff = await requireStaffPage("/admin");
  const [m, settings] = await Promise.all([getAdminDashboardMetrics(), getStoreSettings()]);
  const money = (n: number) => formatMoney(n, settings.currency);

  const canOrders = staff.permissions.has("orders.read");
  const canStock = staff.permissions.has("products.read");
  const canBookings = staff.permissions.has("bookings.manage");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">30-day revenue</CardTitle>
            <TrendingUp className="size-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold text-ink tabular-nums">{money(m.revenue30dMinor)}</p>
            <p className="mt-1 text-xs text-neutral">
              {m.orders30d} paid orders · Today {money(m.revenueTodayMinor)}
            </p>
          </CardContent>
        </Card>

        <Link href={canOrders ? "/admin/orders" : "/admin"} className="group">
          <Card className="h-full transition-colors group-hover:border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">
                Orders to fulfil
              </CardTitle>
              <ShoppingBag className="size-4 text-neutral" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-ink tabular-nums">{m.pendingOrdersCount}</p>
              <p className="mt-1 text-xs text-neutral">Pending, processing, or ready</p>
            </CardContent>
          </Card>
        </Link>

        <Link href={canBookings ? "/admin/bookings" : "/admin"} className="group">
          <Card className="h-full transition-colors group-hover:border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">
                Upcoming bookings
              </CardTitle>
              <Calendar className="size-4 text-neutral" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-ink tabular-nums">{m.upcomingBookingsCount}</p>
              <p className="mt-1 text-xs text-neutral">Scheduled in the next 7 days</p>
            </CardContent>
          </Card>
        </Link>

        <Link href={canStock ? "/admin/inventory?filter=low" : "/admin"} className="group">
          <Card className="h-full transition-colors group-hover:border-primary/40">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">Stock alerts</CardTitle>
              <AlertTriangle
                className={`size-4 ${m.outOfStockCount > 0 ? "text-destructive" : m.lowStockCount > 0 ? "text-warning" : "text-neutral"}`}
              />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-ink tabular-nums">{m.lowStockCount + m.outOfStockCount}</p>
              <p className="mt-1 text-xs text-neutral">
                {m.outOfStockCount} out of stock · {m.lowStockCount} low
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {canOrders && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent orders</CardTitle>
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                View all <ArrowRight className="size-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {m.recentOrders.length === 0 ? (
                <p className="text-sm text-neutral">No orders recorded yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {m.recentOrders.map((o) => (
                    <li key={o.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/orders/${o.id}`}
                          className="font-mono text-sm font-semibold text-ink hover:text-primary"
                        >
                          {o.saleNumber}
                        </Link>
                        <p className="truncate text-xs text-neutral">{o.customerName}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge kind="order" value={o.status} />
                        <span className="text-sm font-semibold text-ink tabular-nums">{money(o.totalAmountMinor)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        {canBookings && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Next workshop bookings</CardTitle>
              <Link
                href="/admin/bookings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Schedule <ArrowRight className="size-3" />
              </Link>
            </CardHeader>
            <CardContent>
              {m.upcomingBookings.length === 0 ? (
                <p className="text-sm text-neutral">No upcoming workshop appointments.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {m.upcomingBookings.map((b) => {
                    const meta = BOOKING_STATUS_META[b.status];
                    return (
                      <li key={b.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <Link
                            href={`/admin/bookings/${b.id}`}
                            className="text-sm font-semibold text-ink hover:text-primary"
                          >
                            {b.customerName}
                          </Link>
                          <p className="truncate text-xs text-neutral">
                            {formatInZone(b.scheduledAt, settings.timezone, {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}{" "}
                            · {b.vehicleDescription}
                          </p>
                        </div>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {canStock && m.lowStockProducts.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Package className="size-4 text-warning" /> Low & out-of-stock parts
            </CardTitle>
            <Link
              href="/admin/inventory?filter=low"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Manage inventory <ArrowRight className="size-3" />
            </Link>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {m.lowStockProducts.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/products/${p.id}`}
                      className="truncate text-sm font-semibold text-ink hover:text-primary"
                    >
                      {p.name}
                    </Link>
                    <p className="font-mono text-xs text-neutral">SKU {p.sku}</p>
                  </div>
                  <Badge variant={p.quantity <= 0 ? "destructive" : "warning"}>
                    {p.quantity <= 0 ? "Out of stock" : `${p.quantity} left (min ${p.restockLevel})`}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
