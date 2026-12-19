import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getFinanceOverview } from "@/features/admin/finance/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Finance" };

export default function AdminFinancePage() {
  return (
    <Suspense fallback={<Skeleton className="h-72 rounded-xl" />}>
      <FinanceOverviewSection />
    </Suspense>
  );
}

async function FinanceOverviewSection() {
  await requireStaffPage("/admin/finance", "finance.view");
  const [summary, settings] = await Promise.all([getFinanceOverview(), getStoreSettings()]);
  const money = (n: number) => formatMoney(n, settings.currency);

  const cards = [
    {
      label: "Paid sales revenue",
      value: money(summary.salesRevenueMinor),
      sub: `${summary.salesCount} paid orders`,
      href: "/admin/orders",
    },
    {
      label: "Other income",
      value: money(summary.otherIncomeMinor),
      sub: `${summary.incomeCount} ledger entries`,
      href: "/admin/finance/income",
    },
    {
      label: "Purchase spend",
      value: money(summary.purchaseSpendMinor),
      sub: `${summary.purchaseCount} purchase orders`,
      href: "/admin/purchases",
    },
    {
      label: "Operating expenses",
      value: money(summary.expensesMinor),
      sub: `${summary.expenseCount} expense entries`,
      href: "/admin/finance/expenses",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="group">
            <Card className="h-full transition-colors group-hover:border-primary/40">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">{c.label}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-extrabold text-ink tabular-nums">{c.value}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-neutral">
                  {c.sub}
                  <ArrowRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">Net cashflow</CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={`text-2xl font-extrabold tabular-nums ${summary.netCashflowMinor >= 0 ? "text-success" : "text-destructive"}`}
            >
              {summary.netCashflowMinor >= 0 ? "+" : "−"}
              {money(Math.abs(summary.netCashflowMinor))}
            </p>
            <p className="mt-1 text-xs text-neutral">
              Inflow {money(summary.totalInflowMinor)} − Outflow {money(summary.totalOutflowMinor)}
            </p>
          </CardContent>
        </Card>

        <Link href="/admin/finance/invoices" className="group">
          <Card className="h-full transition-colors group-hover:border-primary/40">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">
                Unpaid invoices
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-ink tabular-nums">{money(summary.unpaidInvoicesMinor)}</p>
              <p className="mt-1 text-xs text-neutral">{summary.unpaidInvoicesCount} sent or overdue</p>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/finance/coupons" className="group">
          <Card className="h-full transition-colors group-hover:border-primary/40">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-semibold tracking-wide text-neutral uppercase">
                Active coupons
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-extrabold text-ink tabular-nums">{summary.activeCouponsCount}</p>
              <p className="mt-1 text-xs text-neutral">Manage storefront discount codes</p>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
