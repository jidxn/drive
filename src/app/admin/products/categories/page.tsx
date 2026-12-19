import { Tags } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { CategoriesManager } from "@/features/admin/products/client/categories-manager";
import { CategoriesSkeleton } from "@/features/admin/products/client/product-skeletons";
import { listCategoriesWithCounts } from "@/features/admin/products/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { BackLink } from "@/shared/components/admin/panel";
import { PageHeader, PageTitle } from "@/shared/components/common/page-header";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <div className="space-y-6">
      <BackLink href="/admin/products">Products</BackLink>
      <PageHeader>
        <PageTitle icon={Tags} description="Organise the catalog. Categories appear as shop navigation and filters.">
          Categories
        </PageTitle>
      </PageHeader>
      <Suspense fallback={<CategoriesSkeleton />}>
        <CategoriesSection />
      </Suspense>
    </div>
  );
}

async function CategoriesSection() {
  const staff = await requireStaffPage("/admin/products/categories", "products.read");
  const rows = await listCategoriesWithCounts();

  return <CategoriesManager categories={rows} canManage={staff.permissions.has("products.manage")} />;
}
