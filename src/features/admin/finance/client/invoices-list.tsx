"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { DataList, type DataColumn } from "@/shared/components/admin/data-list";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Button } from "@/shared/components/ui/button";
import { formatMoney } from "@/shared/config/currencies";

import type { InvoiceListItem } from "../server/queries";

export function InvoicesList({
  invoices,
  currency,
  canManage,
}: {
  invoices: InvoiceListItem[];
  currency: string;
  canManage: boolean;
}) {
  const columns: DataColumn<InvoiceListItem>[] = [
    {
      key: "number",
      header: "Invoice #",
      sortValue: (i) => i.invoiceNumber,
      cell: (i) => (
        <div>
          <span className="font-mono font-semibold text-ink">{i.invoiceNumber}</span>
          <p className="text-xs text-neutral">
            {new Date(i.issueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      sortValue: (i) => i.customerName.toLowerCase(),
      cell: (i) => (
        <div>
          <p className="font-medium text-ink">{i.customerName}</p>
          {i.customerEmail && <p className="text-xs text-neutral">{i.customerEmail}</p>}
        </div>
      ),
    },
    {
      key: "due",
      header: "Due",
      sortValue: (i) => (i.dueDate ? new Date(i.dueDate).getTime() : 0),
      cell: (i) =>
        i.dueDate
          ? new Date(i.dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
          : "—",
    },
    {
      key: "status",
      header: "Status",
      sortValue: (i) => i.status,
      cell: (i) => <StatusBadge kind="invoice" value={i.status} />,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      sortValue: (i) => i.totalAmountMinor,
      cell: (i) => (
        <span className="font-semibold text-ink tabular-nums">{formatMoney(i.totalAmountMinor, currency)}</span>
      ),
    },
  ];

  return (
    <DataList
      rows={invoices}
      getRowId={(i) => i.id}
      columns={columns}
      rowHref={(i) => `/admin/finance/invoices/${i.id}`}
      searchText={(i) => `${i.invoiceNumber} ${i.customerName} ${i.customerEmail ?? ""}`}
      searchPlaceholder="Search invoice # or customer…"
      filters={[
        { key: "open", label: "Open", predicate: (i) => ["draft", "sent", "overdue"].includes(i.status) },
        { key: "paid", label: "Paid", predicate: (i) => i.status === "paid" },
        { key: "void", label: "Void", predicate: (i) => i.status === "void" },
      ]}
      toolbar={
        canManage ? (
          <Button asChild size="sm">
            <Link href="/admin/finance/invoices/new">
              <Plus /> New invoice
            </Link>
          </Button>
        ) : undefined
      }
      mobile={(i) => ({
        title: i.invoiceNumber,
        subtitle: i.customerName,
        value: formatMoney(i.totalAmountMinor, currency),
        badge: <StatusBadge kind="invoice" value={i.status} />,
      })}
      empty={{
        title: "No invoices yet",
        description: "Generate standalone invoices or create one directly from any order.",
        action: canManage ? (
          <Button asChild>
            <Link href="/admin/finance/invoices/new">
              <Plus /> New invoice
            </Link>
          </Button>
        ) : undefined,
      }}
    />
  );
}
