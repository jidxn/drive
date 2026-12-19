import { Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listOrdersForBuyer } from "@/features/admin/sales/server/queries";
import { getCustomerByUserId } from "@/features/storefront/checkout/server/queries";
import { requireUserPage } from "@/shared/authz/session";
import { LoadingRegion } from "@/shared/components/common/skeletons";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { cn } from "@/shared/lib/utils";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Orders" };

export default function AccountOrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <AccountOrdersSection />
    </Suspense>
  );
}

async function AccountOrdersSection() {
  const user = await requireUserPage("/account/orders");
  const [settings, customer] = await Promise.all([getStoreSettings(), getCustomerByUserId(user.id)]);
  const orders = await listOrdersForBuyer(user.id, customer?.id);

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-16 text-center">
        <Package className="size-10 text-neutral" />
        <p className="mt-4 text-lg font-bold text-ink">No orders yet</p>
        <p className="mt-1 text-sm text-neutral">Orders you place while signed in will show up here.</p>
        <Button asChild className="mt-6">
          <Link href="/shop">Browse parts</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <li key={o.id} className="rounded-xl border border-border bg-card p-5 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Link href={`/shop/order/${o.saleNumber}`} className="font-mono font-bold text-ink hover:text-primary">
                {o.saleNumber}
              </Link>
              <p className="text-xs text-neutral">
                {o.createdAt.toLocaleDateString(undefined, { dateStyle: "medium" })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-xs font-bold capitalize",
                  o.status === "completed"
                    ? "bg-success/12 text-success"
                    : o.status === "cancelled"
                      ? "bg-danger/12 text-danger"
                      : "bg-primary-soft text-primary",
                )}
              >
                {o.status}
              </span>
              <span className="font-extrabold text-ink tabular-nums">
                {formatMoney(o.totalAmountMinor, settings.currency)}
              </span>
            </div>
          </div>
          <ul className="mt-4 divide-y divide-border border-t border-border">
            {o.items.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  {i.product ? (
                    <Link
                      href={`/shop/p/${i.product.slug}`}
                      className="line-clamp-1 font-semibold text-ink hover:text-primary"
                    >
                      {i.productName}
                    </Link>
                  ) : (
                    <span className="font-semibold text-ink">{i.productName}</span>
                  )}
                  <span className="text-xs text-neutral">Qty {i.quantity}</span>
                </span>
                <span className="text-sm font-semibold text-ink tabular-nums">
                  {formatMoney(i.subtotalMinor, settings.currency)}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function OrdersSkeleton() {
  return (
    <LoadingRegion label="Loading orders" className="space-y-4">
      <Skeleton className="h-44 rounded-xl" />
      <Skeleton className="h-44 rounded-xl" />
    </LoadingRegion>
  );
}
