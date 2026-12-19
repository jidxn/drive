import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getBusinessReport, parseReportRange, type ReportRangeDays } from "@/features/admin/reports/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { cn } from "@/shared/lib/utils";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Reports & Analytics" };

const RANGES: { days: ReportRangeDays; label: string }[] = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "12 months" },
];

export default function AdminReportsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Reports & Analytics</h1>
        <p className="mt-1 text-sm text-neutral">
          Sales performance, profit margins, inventory valuation, and exports.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <ReportsSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ReportsSection({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireStaffPage("/admin/reports", "reports.view");
  const { days: rawDays } = await searchParams;
  const days = parseReportRange(rawDays);
  const [r, settings] = await Promise.all([getBusinessReport(days), getStoreSettings()]);
  const money = (n: number) => formatMoney(n, settings.currency);
  const maxDayRev = Math.max(...r.dailySeries.map((d) => d.revenueMinor), 1);

  return (
    <div className="space-y-6">
      {/* Period switcher & CSV exports */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-surface-2 p-1">
          {RANGES.map((opt) => (
            <Link
              key={opt.days}
              href={`/admin/reports?days=${opt.days}`}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
                days === opt.days ? "bg-card text-ink shadow-card" : "text-neutral hover:text-ink",
              )}
            >
              {opt.label}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`/api/admin/reports/export?type=sales&days=${days}`}>
              <Download /> Sales CSV
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`/api/admin/reports/export?type=inventory&days=${days}`}>
              <Download /> Inventory CSV
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`/api/admin/reports/export?type=expenses&days=${days}`}>
              <Download /> Expenses CSV
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`/api/admin/reports/export?type=customers&days=${days}`}>
              <Download /> Customers CSV
            </a>
          </Button>
        </div>
      </div>

      {/* Top KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">Paid revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold text-ink tabular-nums">{money(r.revenueMinor)}</p>
            <p className="mt-1 text-xs text-neutral">
              {r.orderCount} orders · Avg {money(r.averageOrderMinor)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">Gross profit</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold text-ink tabular-nums">{money(r.grossProfitMinor)}</p>
            <p className="mt-1 text-xs text-neutral">
              {r.grossMarginPct}% margin · COGS {money(r.cogsMinor)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">Net profit</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={cn(
                "text-2xl font-extrabold tabular-nums",
                r.netProfitMinor >= 0 ? "text-success" : "text-destructive",
              )}
            >
              {r.netProfitMinor >= 0 ? "+" : "−"}
              {money(Math.abs(r.netProfitMinor))}
            </p>
            <p className="mt-1 text-xs text-neutral">
              +{money(r.otherIncomeMinor)} other · −{money(r.expensesMinor)} expenses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">
              Inventory value
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-extrabold text-ink tabular-nums">
              {money(r.inventoryValuation.costValueMinor)}
            </p>
            <p className="mt-1 text-xs text-neutral">
              Retail {money(r.inventoryValuation.retailValueMinor)} · {r.inventoryValuation.totalUnits} units
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Revenue chart + Channel breakdown */}
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Daily paid revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {r.dailySeries.length === 0 ? (
              <p className="py-12 text-center text-sm text-neutral">No paid orders in this period.</p>
            ) : (
              <div className="flex h-48 items-end gap-1.5 overflow-x-auto pt-4">
                {r.dailySeries.map((d) => {
                  const pct = Math.max(6, Math.round((d.revenueMinor / maxDayRev) * 100));
                  return (
                    <div key={d.day} className="group flex min-w-5 flex-1 flex-col items-center gap-1">
                      <div className="relative flex h-36 w-full items-end">
                        <div
                          className="w-full rounded-t-md bg-primary/80 transition-colors group-hover:bg-primary"
                          style={{ height: `${pct}%` }}
                          title={`${d.day}: ${money(d.revenueMinor)} (${d.orders} orders)`}
                        />
                      </div>
                      <span className="text-[10px] text-neutral tabular-nums">{d.day.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sales by channel</CardTitle>
            </CardHeader>
            <CardContent>
              {r.channelBreakdown.length === 0 ? (
                <p className="text-sm text-neutral">No paid sales in this period.</p>
              ) : (
                <ul className="space-y-3">
                  {r.channelBreakdown.map((c) => (
                    <li key={c.channel} className="flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <StatusBadge kind="channel" value={c.channel} />
                        <span className="text-xs text-neutral">{c.orders} orders</span>
                      </div>
                      <span className="font-semibold text-ink tabular-nums">{money(c.revenueMinor)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workshop ({days}d)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral">Total bookings</span>
                <span className="font-semibold text-ink tabular-nums">{r.workshop.total}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral">Completed</span>
                <span className="font-semibold text-success tabular-nums">{r.workshop.completed}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral">Cancelled / no-show</span>
                <span className="font-semibold text-neutral tabular-nums">{r.workshop.cancelled}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-neutral">Estimated value</span>
                <span className="font-bold text-ink tabular-nums">{money(r.workshop.estimatedMinor)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Top products + Top customers */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top selling parts</CardTitle>
          </CardHeader>
          <CardContent>
            {r.topProducts.length === 0 ? (
              <p className="text-sm text-neutral">No parts sold in this period.</p>
            ) : (
              <ul className="divide-y divide-border">
                {r.topProducts.map((p, idx) => (
                  <li
                    key={`${p.productSku}-${idx}`}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      {p.productId ? (
                        <Link
                          href={`/admin/products/${p.productId}`}
                          className="truncate text-sm font-semibold text-ink hover:text-primary"
                        >
                          {p.productName}
                        </Link>
                      ) : (
                        <p className="truncate text-sm font-semibold text-ink">{p.productName}</p>
                      )}
                      <p className="text-xs text-neutral">
                        {p.unitsSold} sold · Profit {money(p.revenueMinor - p.cogsMinor)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                      {money(p.revenueMinor)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top customers</CardTitle>
          </CardHeader>
          <CardContent>
            {r.topCustomers.length === 0 ? (
              <p className="text-sm text-neutral">No paid customer orders in this period.</p>
            ) : (
              <ul className="divide-y divide-border">
                {r.topCustomers.map((c, idx) => (
                  <li
                    key={`${c.customerName}-${idx}`}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      {c.customerId ? (
                        <Link
                          href={`/admin/customers/${c.customerId}`}
                          className="truncate text-sm font-semibold text-ink hover:text-primary"
                        >
                          {c.customerName}
                        </Link>
                      ) : (
                        <p className="truncate text-sm font-semibold text-ink">{c.customerName}</p>
                      )}
                      <p className="text-xs text-neutral">{c.orders} paid orders</p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                      {money(c.revenueMinor)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
