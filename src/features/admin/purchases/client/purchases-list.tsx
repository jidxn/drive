"use client";

import { Plus } from "lucide-react";
import Link from "next/link";

import { DataList, type DataColumn } from "@/shared/components/admin/data-list";
import { StatusBadge } from "@/shared/components/admin/status-badge";
import { Button } from "@/shared/components/ui/button";
import { formatMoney } from "@/shared/config/currencies";

import type { PurchaseListItem } from "../server/queries";

export function PurchasesList({ purchases, currency }: { purchases: PurchaseListItem[]; currency: string }) {
  const columns: DataColumn<PurchaseListItem>[] = [
    {
      key: "number",
      header: "PO #",
      sortValue: (p) => p.purchaseNumber,
      cell: (p) => (
        <div>
          <span className="font-mono font-semibold text-ink">{p.purchaseNumber}</span>
          <p className="text-xs text-neutral">
            {new Date(p.purchaseDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
      ),
    },
    {
      key: "supplier",
      header: "Supplier",
      sortValue: (p) => p.supplierName.toLowerCase(),
      cell: (p) => <span className="font-medium text-ink">{p.supplierName}</span>,
    },
    {
      key: "items",
      header: "Items",
      align: "right",
      sortValue: (p) => p.items.reduce((s, i) => s + i.quantity, 0),
      cell: (p) => <span className="tabular-nums">{p.items.reduce((s, i) => s + i.quantity, 0)}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortValue: (p) => p.purchaseStatus,
      cell: (p) => <StatusBadge kind="purchase" value={p.purchaseStatus} />,
    },
    {
      key: "payment",
      header: "Payment",
      sortValue: (p) => p.paymentStatus,
      cell: (p) => <StatusBadge kind="payment" value={p.paymentStatus} />,
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      sortValue: (p) => p.totalAmountMinor,
      cell: (p) => (
        <span className="font-semibold text-ink tabular-nums">{formatMoney(p.totalAmountMinor, currency)}</span>
      ),
    },
  ];

  return (
    <DataList
      rows={purchases}
      getRowId={(p) => p.id}
      columns={columns}
      rowHref={(p) => `/admin/purchases/${p.id}`}
      searchText={(p) => `${p.purchaseNumber} ${p.supplierName}`}
      searchPlaceholder="Search PO # or supplier…"
      filters={[
        { key: "open", label: "Open", predicate: (p) => ["draft", "ordered", "shipped"].includes(p.purchaseStatus) },
        { key: "received", label: "Received", predicate: (p) => p.purchaseStatus === "received" },
        {
          key: "unpaid",
          label: "Unpaid",
          predicate: (p) => ["pending", "partial", "overdue"].includes(p.paymentStatus),
        },
      ]}
      toolbar={
        <Button asChild size="sm">
          <Link href="/admin/purchases/new">
            <Plus /> New purchase order
          </Link>
        </Button>
      }
      mobile={(p) => ({
        title: p.purchaseNumber,
        subtitle: p.supplierName,
        value: formatMoney(p.totalAmountMinor, currency),
        badge: <StatusBadge kind="purchase" value={p.purchaseStatus} />,
        footer: <StatusBadge kind="payment" value={p.paymentStatus} />,
      })}
      empty={{
        title: "No purchase orders yet",
        description: "Create a purchase order to restock inventory from your suppliers.",
        action: (
          <Button asChild>
            <Link href="/admin/purchases/new">
              <Plus /> New purchase order
            </Link>
          </Button>
        ),
      }}
    />
  );
}
