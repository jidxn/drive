import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductForm } from "@/features/admin/products/client/product-form";
import { ProductFormSkeleton } from "@/features/admin/products/client/product-skeletons";
import { listCategories, listVehicleOptions } from "@/features/admin/products/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <Suspense fallback={<ProductFormSkeleton />}>
      <NewProductSection />
    </Suspense>
  );
}

async function NewProductSection() {
  await requireStaffPage("/admin/products/new", "products.manage");
  const [settings, vehicles, categories] = await Promise.all([
    getStoreSettingsUncached(),
    listVehicleOptions(),
    listCategories(),
  ]);

  return (
    <ProductForm
      currency={settings.currency}
      vehicles={vehicles}
      availableCategories={categories.map((c) => ({ id: c.id, name: c.name }))}
      defaultValues={{ restockLevel: settings.lowStockThreshold }}
    />
  );
}
