import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductForm } from "@/features/admin/products/client/product-form";
import { ProductFormSkeleton } from "@/features/admin/products/client/product-skeletons";
import { getProductById, listCategories, listVehicleOptions } from "@/features/admin/products/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params }: { params: Promise<{ productId: string }> }) {
  return (
    <Suspense fallback={<ProductFormSkeleton />}>
      <EditProductSection params={params} />
    </Suspense>
  );
}

async function EditProductSection({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const staff = await requireStaffPage(`/admin/products/${productId}/edit`, "products.manage");
  const [settings, product, vehicles, categories] = await Promise.all([
    getStoreSettingsUncached(),
    getProductById(productId),
    listVehicleOptions(),
    listCategories(),
  ]);
  if (!product) notFound();

  return (
    <ProductForm
      currency={settings.currency}
      productId={product.id}
      vehicles={vehicles}
      availableCategories={categories.map((c) => ({ id: c.id, name: c.name }))}
      canAdjustStock={staff.permissions.has("inventory.adjust")}
      defaultValues={{
        name: product.name,
        sku: product.sku,
        partNumber: product.partNumber ?? "",
        oemNumbers: product.oemNumbers,
        brand: product.brand ?? "",
        model: product.model ?? "",
        description: product.description ?? "",
        condition: product.condition,
        warrantyMonths: product.warrantyMonths,
        sellingPriceMinor: product.sellingPriceMinor,
        compareAtPriceMinor: product.compareAtPriceMinor,
        costPriceMinor: product.costPriceMinor,
        quantity: product.quantity,
        restockLevel: product.restockLevel,
        isActive: product.isActive,
        isFeatured: product.isFeatured,
        isUniversal: product.isUniversal,
        categories: product.productCategories.map((pc) => pc.category.name),
        images: product.images.map((img) => ({ url: img.url, fileKey: img.fileKey, isPrimary: img.isPrimary })),
        fitments: product.fitments.map((f) => ({
          makeId: f.makeId,
          modelId: f.modelId ?? "",
          yearFrom: f.yearFrom,
          yearTo: f.yearTo,
          engine: f.engine ?? "",
          notes: f.notes ?? "",
        })),
      }}
    />
  );
}
