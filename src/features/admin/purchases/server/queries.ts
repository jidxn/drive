import "server-only";

import { asc, desc, eq, isNull } from "drizzle-orm";

import { db } from "@/shared/db";
import { product, purchase, supplier } from "@/shared/db/schema";

export async function listPurchases() {
  return db.query.purchase.findMany({
    orderBy: [desc(purchase.purchaseDate), desc(purchase.createdAt)],
    with: { items: true },
  });
}

export type PurchaseListItem = Awaited<ReturnType<typeof listPurchases>>[number];

export async function getPurchaseById(id: string) {
  return db.query.purchase.findFirst({
    where: eq(purchase.id, id),
    with: {
      supplier: true,
      items: true,
    },
  });
}

export async function getPurchaseFormOptions() {
  const [suppliers, products] = await Promise.all([
    db.query.supplier.findMany({
      where: isNull(supplier.deletedAt),
      orderBy: [asc(supplier.companyName)],
      columns: { id: true, companyName: true },
    }),
    db.query.product.findMany({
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
    }),
  ]);
  return { suppliers, products };
}
