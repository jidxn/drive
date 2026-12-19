import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { InvoiceForm } from "@/features/admin/finance/client/invoice-form";
import { getInvoiceFormOptions } from "@/features/admin/finance/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettings } from "@/shared/store/settings";

export const metadata: Metadata = { title: "New invoice" };

export default function NewInvoicePage({ searchParams }: { searchParams: Promise<{ saleId?: string }> }) {
  return (
    <div className="space-y-4">
      <Link
        href="/admin/finance/invoices"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral hover:text-ink"
      >
        <ArrowLeft className="size-4" /> Invoices
      </Link>
      <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
        <NewInvoiceSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewInvoiceSection({ searchParams }: { searchParams: Promise<{ saleId?: string }> }) {
  await requireStaffPage("/admin/finance/invoices/new", "finance.manage");
  const { saleId } = await searchParams;
  const [options, settings] = await Promise.all([getInvoiceFormOptions(saleId), getStoreSettings()]);
  return (
    <InvoiceForm customers={options.customers} sourceSale={options.sourceSale ?? null} currency={settings.currency} />
  );
}
