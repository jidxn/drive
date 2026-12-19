import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  ne,
  notInArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";
import { z } from "zod";

import { db } from "@/shared/db";
import {
  category,
  image,
  product,
  productCategory,
  productFitment,
  vehicleMake,
  vehicleModel,
} from "@/shared/db/schema";
import { BUCKETS, presignGet } from "@/shared/lib/storage";

export type VehicleSelection = {
  makeId: string;
  modelId?: string | null;
  year?: number | null;
  label: string;
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  partNumber: string | null;
  sellingPriceMinor: number;
  compareAtPriceMinor: number | null;
  quantity: number;
  condition: "new" | "used" | "refurbished";
  imageUrl: string | null;
  /** null = no vehicle selected; true/false = fits the selected vehicle. */
  fits: boolean | null;
};

export type CatalogSort = "relevance" | "newest" | "price-asc" | "price-desc" | "name";

export type CatalogFilters = {
  q?: string;
  category?: string; // category slug
  brand?: string;
  vehicle?: VehicleSelection | null;
  /** Only show parts that fit the selected vehicle. */
  fitsOnly?: boolean;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  inStock?: boolean;
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
};

const active = and(eq(product.isActive, true), isNull(product.deletedAt))!;

/** SQL predicate: product fits the vehicle (or is universal). */
function fitsVehicle(v: VehicleSelection): SQL {
  const conds: SQL[] = [sql`${productFitment.productId} = ${product.id}`, eq(productFitment.makeId, v.makeId)];
  if (v.modelId) {
    conds.push(or(isNull(productFitment.modelId), eq(productFitment.modelId, v.modelId))!);
  }
  if (v.year) {
    conds.push(or(isNull(productFitment.yearFrom), lte(productFitment.yearFrom, v.year))!);
    conds.push(or(isNull(productFitment.yearTo), gte(productFitment.yearTo, v.year))!);
  }
  return sql`(${product.isUniversal} OR EXISTS (SELECT 1 FROM ${productFitment} WHERE ${and(...conds)}))`;
}

function searchPredicate(q: string): SQL {
  const term = `%${q.replace(/[%_]/g, (m) => `\\${m}`)}%`;
  return or(
    ilike(product.name, term),
    ilike(product.sku, term),
    ilike(product.partNumber, term),
    ilike(product.brand, term),
    ilike(product.model, term),
    sql`array_to_string(${product.oemNumbers}, ' ') ILIKE ${term}`,
  )!;
}

async function primaryImages(productIds: string[]) {
  if (productIds.length === 0) return new Map<string, string>();
  await connection();
  const rows = await db
    .select({ productId: image.productId, fileKey: image.fileKey, isPrimary: image.isPrimary })
    .from(image)
    .where(inArray(image.productId, productIds));

  const keyMap = new Map<string, string>();
  for (const r of rows) {
    if (r.isPrimary || !keyMap.has(r.productId)) keyMap.set(r.productId, r.fileKey);
  }

  const entries = await Promise.all(
    [...keyMap.entries()].map(
      async ([productId, fileKey]) => [productId, await presignGet(BUCKETS.uploads, fileKey)] as const,
    ),
  );
  return new Map<string, string>(entries);
}

async function toCatalogProducts(
  rows: Array<typeof product.$inferSelect>,
  vehicle?: VehicleSelection | null,
): Promise<CatalogProduct[]> {
  const ids = rows.map((r) => r.id);
  const images = await primaryImages(ids);

  let fitting: Set<string> | null = null;
  if (vehicle && ids.length) {
    const fitRows = await db
      .select({ id: product.id })
      .from(product)
      .where(and(inArray(product.id, ids), fitsVehicle(vehicle)));
    fitting = new Set(fitRows.map((r) => r.id));
  }

  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    partNumber: p.partNumber,
    sellingPriceMinor: p.sellingPriceMinor,
    compareAtPriceMinor: p.compareAtPriceMinor,
    quantity: p.quantity,
    condition: p.condition,
    imageUrl: images.get(p.id) ?? null,
    fits: fitting ? fitting.has(p.id) : null,
  }));
}

export async function searchCatalog(filters: CatalogFilters) {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 24, 1), 60);
  const page = Math.max(filters.page ?? 1, 1);

  const where: SQL[] = [active];
  const q = filters.q?.trim().slice(0, 80);
  if (q) where.push(searchPredicate(q));
  if (filters.brand) where.push(ilike(product.brand, filters.brand));
  if (filters.minPriceMinor !== undefined) where.push(gte(product.sellingPriceMinor, filters.minPriceMinor));
  if (filters.maxPriceMinor !== undefined) where.push(lte(product.sellingPriceMinor, filters.maxPriceMinor));
  if (filters.inStock) where.push(sql`${product.quantity} > 0`);
  if (filters.vehicle && filters.fitsOnly) where.push(fitsVehicle(filters.vehicle));
  if (filters.category) {
    where.push(
      sql`EXISTS (SELECT 1 FROM ${productCategory} JOIN ${category} ON ${category.id} = ${productCategory.categoryId} WHERE ${productCategory.productId} = ${product.id} AND ${category.slug} = ${filters.category})`,
    );
  }
  const whereClause = and(...where);

  const sort = filters.sort ?? (q ? "relevance" : "newest");
  const orderBy =
    sort === "price-asc"
      ? [asc(product.sellingPriceMinor)]
      : sort === "price-desc"
        ? [desc(product.sellingPriceMinor)]
        : sort === "name"
          ? [asc(product.name)]
          : sort === "relevance" && q
            ? [
                desc(sql`(${product.partNumber} ILIKE ${q} OR ${product.sku} ILIKE ${q})`),
                desc(sql`${product.quantity} > 0`),
                desc(product.createdAt),
              ]
            : [desc(sql`${product.quantity} > 0`), desc(product.createdAt)];

  const [rows, [{ total }], brandRows] = await Promise.all([
    db
      .select()
      .from(product)
      .where(whereClause)
      .orderBy(...orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(product).where(whereClause),
    db
      .select({ brand: product.brand, n: count() })
      .from(product)
      .where(and(active, sql`${product.brand} IS NOT NULL`))
      .groupBy(product.brand)
      .orderBy(asc(product.brand)),
  ]);

  return {
    items: await toCatalogProducts(rows, filters.vehicle),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    brands: brandRows.filter((b) => b.brand).map((b) => ({ name: b.brand!, count: b.n })),
  };
}

export const getProductBySlug = cache(async (slug: string) => {
  const row = await db.query.product.findFirst({
    where: and(eq(product.slug, slug), active),
    with: {
      images: { orderBy: (i, { desc }) => [desc(i.isPrimary), desc(i.createdAt)] },
      productCategories: { with: { category: true } },
      fitments: { with: { make: true, model: true } },
    },
  });
  if (!row) return null;
  if (row.images.length > 0) await connection();
  const images = await Promise.all(
    row.images.map(async (img) => ({
      ...img,
      url: await presignGet(BUCKETS.uploads, img.fileKey),
    })),
  );
  return { ...row, images };
});

export async function productFitsVehicle(productId: string, vehicle: VehicleSelection) {
  const [row] = await db
    .select({ id: product.id })
    .from(product)
    .where(and(eq(product.id, productId), fitsVehicle(vehicle)))
    .limit(1);
  return !!row;
}

export async function getRelatedProducts(
  productId: string,
  categoryIds: string[],
  vehicle?: VehicleSelection | null,
  limit = 4,
) {
  if (categoryIds.length === 0) return getLatestProducts(limit, vehicle, [productId]);
  const rows = await db
    .select()
    .from(product)
    .where(
      and(
        active,
        ne(product.id, productId),
        sql`EXISTS (SELECT 1 FROM ${productCategory} WHERE ${productCategory.productId} = ${product.id} AND ${inArray(productCategory.categoryId, categoryIds)})`,
      ),
    )
    .orderBy(desc(sql`${product.quantity} > 0`), desc(product.isFeatured), desc(product.createdAt))
    .limit(limit);
  return toCatalogProducts(rows, vehicle);
}

export async function getFeaturedProducts(limit = 8, vehicle?: VehicleSelection | null) {
  const rows = await db
    .select()
    .from(product)
    .where(and(active, eq(product.isFeatured, true)))
    .orderBy(desc(product.updatedAt))
    .limit(limit);
  return toCatalogProducts(rows, vehicle);
}

export async function getLatestProducts(limit = 8, vehicle?: VehicleSelection | null, excludeIds: string[] = []) {
  const rows = await db
    .select()
    .from(product)
    .where(excludeIds.length ? and(active, notInArray(product.id, excludeIds)) : active)
    .orderBy(desc(product.createdAt))
    .limit(limit);
  return toCatalogProducts(rows, vehicle);
}

export async function listCategoriesWithCounts() {
  "use cache";
  cacheTag("catalog");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return db
    .select({
      id: category.id,
      name: category.name,
      slug: category.slug,
      icon: category.icon,
      productCount: sql<number>`count(${product.id})::int`,
    })
    .from(category)
    .leftJoin(productCategory, eq(productCategory.categoryId, category.id))
    .leftJoin(product, and(eq(product.id, productCategory.productId), active))
    .groupBy(category.id)
    .orderBy(asc(category.sortOrder), asc(category.name));
}

export async function getCategoryBySlug(slug: string) {
  "use cache";
  cacheTag("catalog");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return db.query.category.findFirst({ where: eq(category.slug, slug) });
}

export async function listVehicleMakes() {
  "use cache";
  cacheTag("catalog");
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  return db.query.vehicleMake.findMany({
    orderBy: [asc(vehicleMake.name)],
    columns: { id: true, name: true, slug: true },
  });
}

export async function listModelsForMake(makeId: string) {
  if (!z.uuid().safeParse(makeId).success) return [];
  return db.query.vehicleModel.findMany({
    where: eq(vehicleModel.makeId, makeId),
    orderBy: [asc(vehicleModel.name)],
    columns: { id: true, name: true, slug: true },
  });
}

export async function countActiveProducts(): Promise<number> {
  "use cache";
  cacheTag("catalog");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  const [{ n }] = await db.select({ n: count() }).from(product).where(active);
  return n;
}
