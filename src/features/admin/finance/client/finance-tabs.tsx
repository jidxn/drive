"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/shared/lib/utils";

const TABS = [
  { href: "/admin/finance", label: "Overview", exact: true },
  { href: "/admin/finance/income", label: "Income" },
  { href: "/admin/finance/expenses", label: "Expenses" },
  { href: "/admin/finance/invoices", label: "Invoices" },
  { href: "/admin/finance/coupons", label: "Coupons" },
];

export function FinanceTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Finance sections" className="flex gap-1 overflow-x-auto border-b border-border pb-px">
      {TABS.map((t) => {
        const active = t.exact ? pathname === t.href : pathname === t.href || pathname.startsWith(`${t.href}/`);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors",
              active ? "border-primary text-ink" : "border-transparent text-neutral hover:text-ink",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
