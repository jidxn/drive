"use client";

import {
  Box,
  CalendarPlus,
  Factory,
  FileText,
  Plus,
  Receipt,
  ShoppingBag,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import type { PermissionKey } from "@/shared/authz/permissions";
import { Button } from "@/shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";

type QuickAction = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  permission: PermissionKey;
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    href: "/admin/products/new",
    label: "New product",
    description: "Add a part to your catalog",
    icon: Box,
    permission: "products.manage",
  },
  {
    href: "/admin/orders/new",
    label: "Record sale",
    description: "Log a walk-in or POS order",
    icon: ShoppingBag,
    permission: "orders.manage",
  },
  {
    href: "/admin/purchases/new",
    label: "New purchase order",
    description: "Restock parts from a supplier",
    icon: Truck,
    permission: "purchases.manage",
  },
  {
    href: "/admin/bookings/new",
    label: "New booking",
    description: "Schedule a workshop job",
    icon: CalendarPlus,
    permission: "bookings.manage",
  },
  {
    href: "/admin/finance/invoices/new",
    label: "New invoice",
    description: "Bill a customer or order",
    icon: FileText,
    permission: "finance.manage",
  },
  {
    href: "/admin/finance/expenses",
    label: "Record expense",
    description: "Log operating costs",
    icon: Receipt,
    permission: "finance.manage",
  },
  {
    href: "/admin/customers",
    label: "Add customer",
    description: "Create a customer profile",
    icon: Users,
    permission: "customers.manage",
  },
  {
    href: "/admin/suppliers",
    label: "Add supplier",
    description: "Add a parts distributor",
    icon: Factory,
    permission: "suppliers.manage",
  },
];

export function QuickCreateModal({ permissions }: { permissions: ReadonlySet<PermissionKey> }) {
  const [open, setOpen] = useState(false);
  const actions = QUICK_ACTIONS.filter((a) => permissions.has(a.permission));
  if (actions.length === 0) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="Quick create"
        title="Quick create"
      >
        <Plus />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Quick create</DialogTitle>
            <DialogDescription>Jump straight to creating a new record.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {actions.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="group flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/40 hover:bg-surface-2/60"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-4.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{item.label}</span>
                    <span className="mt-0.5 block text-xs text-neutral">{item.description}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
