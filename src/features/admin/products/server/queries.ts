import "server-only";

import { and, asc, count, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/shared/db";
import { category, product, productCategory } from "@/shared/db/schema";
import { BUCKETS, presignGet } from "@/shared/lib/storage";

const productWith = {
  images: true,
  productCategories: { with: { category: true } },
} as const;

async function presignImages<T extends { fileKey: string }>(images: T[]): Promise<Array<T & { url: string }>> {
  return Promise.all(
    images.map(async (img) => ({
      ...img,
      url: await presignGet(BUCKETS.uploads, img.fileKey),
    })),
  );
}

export async function listProducts() {
  const rows = await db.query.product.findMany({
    where: isNull(product.deletedAt),
    orderBy: [desc(product.createdAt)],
    with: productWith,
  });
  return Promise.all(
    rows.map(async (p) => ({
      ...p,
      images: await presignImages(p.images),
    })),
  );
}

export async function getProductById(productId: string) {
  if (!z.uuid().safeParse(productId).success) return null;
  const row = await db.query.product.findFirst({
    where: and(eq(product.id, productId), isNull(product.deletedAt)),
    with: {
      ...productWith,
      fitments: { with: { make: true, model: true } },
      inventoryLogs: {
        orderBy: (l, { desc }) => [desc(l.createdAt)],
        limit: 20,
      },
    },
  });
  if (!row) return null;
  return {
    ...row,
    images: await presignImages(row.images),
  };
}

/** Makes with their models, for the fitment editor. */
export async function listVehicleOptions() {
  return db.query.vehicleMake.findMany({
    orderBy: (m, { asc }) => [asc(m.name)],
    columns: { id: true, name: true },
    with: { models: { columns: { id: true, name: true }, orderBy: (m, { asc }) => [asc(m.name)] } },
  });
}

export async function listCategories() {
  return db.query.category.findMany({
    orderBy: [asc(category.sortOrder), asc(category.name)],
  });
}

export async function listCategoriesWithCounts() {
  return db
    .select({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      icon: category.icon,
      sortOrder: category.sortOrder,
      productCount: count(product.id),
    })
    .from(category)
    .leftJoin(productCategory, eq(productCategory.categoryId, category.id))
    .leftJoin(product, and(eq(product.id, productCategory.productId), isNull(product.deletedAt)))
    .groupBy(category.id)
    .orderBy(asc(category.sortOrder), asc(category.name));
}

export async function listProductOptions() {
  return db.query.product.findMany({
    where: isNull(product.deletedAt),
    orderBy: [asc(product.name)],
    columns: {
      id: true,
      name: true,
      sku: true,
      code: true,
      quantity: true,
      costPriceMinor: true,
      sellingPriceMinor: true,
    },
  });
}
