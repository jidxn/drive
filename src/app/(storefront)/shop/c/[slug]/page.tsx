import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getCategoryBySlug } from "@/features/storefront/catalog/server/queries";
import { CatalogView, type CatalogSearchParams } from "@/features/storefront/ui/catalog-view";
import { CatalogSkeleton } from "@/features/storefront/ui/storefront-skeletons";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const category = await getCategoryBySlug((await params).slug);
  if (!category) return { title: "Category not found" };
  return {
    title: `${category.name} — auto parts`,
    description: category.description ?? `Shop ${category.name.toLowerCase()} for your vehicle at MAXDRIVE.`,
    alternates: { canonical: `/shop/c/${category.slug}` },
  };
}

export default function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <CategorySection params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategorySection({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<CatalogSearchParams>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();
  return <CatalogView category={category} searchParams={sp} />;
}
