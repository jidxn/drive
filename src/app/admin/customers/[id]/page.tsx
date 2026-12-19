import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CustomerEditForm } from "@/features/admin/customers/client/customer-edit-form";
import { getCustomerById } from "@/features/admin/customers/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { BOOKING_STATUS_META } from "@/features/workshop/status";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { formatMoney } from "@/shared/config/currencies";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Customer" };

export default function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <CustomerDetailSection params={params} />
    </Suspense>
  );
}

async function CustomerDetailSection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaffPage(`/admin/customers/${id}`, "customers.manage");
  const [data, settings] = await Promise.all([getCustomerById(id), getStoreSettings()]);
  if (!data) notFound();

  const { customer, sales, bookings } = data;
  const currency = settings.currency;
  const paidTotal = sales.filter((s) => s.paymentStatus === "paid").reduce((sum, s) => sum + s.totalAmountMinor, 0);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral hover:text-ink"
        >
          <ArrowLeft className="size-4" /> Customers
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink">{customer.name}</h1>
            <p className="mt-0.5 text-sm text-neutral">
              {sales.length} orders · {bookings.length} bookings · {formatMoney(paidTotal, currency)} paid
            </p>
          </div>
          <Badge variant={customer.customerType === "business" ? "default" : "secondary"}>
            {customer.customerType === "business" ? "Business" : "Individual"}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <CustomerEditForm customer={customer} />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Orders ({sales.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {sales.length === 0 ? (
                <p className="text-sm text-neutral">No orders recorded for this customer yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {sales.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/orders/${s.id}`}
                          className="font-mono text-sm font-semibold text-ink hover:text-primary"
                        >
                          {s.saleNumber}
                        </Link>
                        <p className="text-xs text-neutral">
                          {new Date(s.saleDate).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge kind="payment" value={s.paymentStatus} />
                        <span className="text-sm font-semibold text-ink tabular-nums">
                          {formatMoney(s.totalAmountMinor, currency)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Workshop bookings ({bookings.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {bookings.length === 0 ? (
                <p className="text-sm text-neutral">No workshop bookings for this customer yet.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {bookings.map((b) => {
                    const meta = BOOKING_STATUS_META[b.status];
                    return (
                      <li key={b.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                          <Link
                            href={`/admin/bookings/${b.id}`}
                            className="font-mono text-sm font-semibold text-ink hover:text-primary"
                          >
                            {b.bookingNumber}
                          </Link>
                          <p className="text-xs text-neutral">
                            {new Date(b.scheduledAt).toLocaleString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {b.vehicleDescription && ` · ${b.vehicleDescription}`}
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
        </div>
      </div>
    </div>
  );
}
