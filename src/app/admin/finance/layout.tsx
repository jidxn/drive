import { FinanceTabs } from "@/features/admin/finance/client/finance-tabs";

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Finance</h1>
        <p className="mt-1 text-sm text-neutral">Cashflow, ledger entries, invoices, and discount coupons.</p>
        <div className="mt-4">
          <FinanceTabs />
        </div>
      </div>
      {children}
    </div>
  );
}
