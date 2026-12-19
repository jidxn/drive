import { Package, PlusCircle, Tags, X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/shared/components/ui/button";

export function ProductsEmptyState({ canManage }: { canManage: boolean }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 rounded-xl border border-dashed border-border bg-horizon px-6 py-16 text-center">
      <div className="relative flex size-24 items-center justify-center rounded-full border border-border bg-card">
        <Package className="size-10 text-primary md:size-12" />
        <span className="absolute -top-1.5 -right-1.5 flex size-8 items-center justify-center rounded-full bg-surface-2 text-neutral">
          <X className="size-4" />
        </span>
      </div>

      <div className="space-y-2.5 text-neutral">
        <h2 className="text-xl font-bold text-ink md:text-2xl">No products yet</h2>
        <p className="mx-auto max-w-sm text-sm">
          Add products to start tracking your inventory, fitment, orders, and revenue.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {canManage && (
          <Button asChild size="lg" className="gap-2 font-semibold">
            <Link href="/admin/products/new">
              <PlusCircle className="size-4" />
              Add your first product
            </Link>
          </Button>
        )}
        <Button asChild variant="outline" size="lg">
          <Link href="/admin/products/categories">
            <Tags className="size-4" />
            Manage categories
          </Link>
        </Button>
      </div>
    </div>
  );
}
