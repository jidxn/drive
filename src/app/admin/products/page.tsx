import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductsEmptyState } from "@/features/admin/products/client/no-products";
import { ProductsListSkeleton } from "@/features/admin/products/client/product-skeletons";
import { ProductsPageClient } from "@/features/admin/products/client/products-page";
import type { ProductRow } from "@/features/admin/products/client/products-table";
import { listProducts } from "@/features/admin/products/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsListSkeleton />}>
      <ProductsSection />
    </Suspense>
  );
}

async function ProductsSection() {
  const staff = await requireStaffPage("/admin/products", "products.read");
  const [settings, products] = await Promise.all([getStoreSettingsUncached(), listProducts()]);
  const canManage = staff.permissions.has("products.manage");

  if (products.length === 0) return <ProductsEmptyState canManage={canManage} />;

  const rows: ProductRow[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    brand: p.brand ?? undefined,
    model: p.model ?? undefined,
    partNumber: p.partNumber,
    oemNumbers: p.oemNumbers,
    isFeatured: p.isFeatured,
    sellingPriceMinor: p.sellingPriceMinor,
    quantity: p.quantity,
    restockLevel: p.restockLevel,
    isActive: p.isActive,
    primaryImageUrl: p.images.find((i) => i.isPrimary)?.url ?? p.images[0]?.url ?? null,
    categories: p.productCategories.map((pc) => pc.category.name),
  }));

  return <ProductsPageClient currency={settings.currency} products={rows} canManage={canManage} />;
}
