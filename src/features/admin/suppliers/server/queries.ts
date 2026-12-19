import "server-only";

import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/shared/db";
import { purchase, supplier } from "@/shared/db/schema";

export async function listSuppliers() {
  return db
    .select({
      id: supplier.id,
      companyName: supplier.companyName,
      contactName: supplier.contactName,
      phone: supplier.phone,
      email: supplier.email,
      website: supplier.website,
      address: supplier.address,
      notes: supplier.notes,
      createdAt: supplier.createdAt,
      purchaseCount: sql<number>`coalesce(count(${purchase.id}) filter (where ${purchase.purchaseStatus} <> 'cancelled'), 0)::int`,
      totalSpendMinor: sql<number>`coalesce(sum(${purchase.totalAmountMinor}) filter (where ${purchase.purchaseStatus} <> 'cancelled'), 0)::int`,
    })
    .from(supplier)
    .leftJoin(purchase, eq(purchase.supplierId, supplier.id))
    .where(isNull(supplier.deletedAt))
    .groupBy(supplier.id)
    .orderBy(desc(supplier.createdAt));
}

export type SupplierListItem = Awaited<ReturnType<typeof listSuppliers>>[number];

export async function getSupplierById(id: string) {
  const row = await db.query.supplier.findFirst({
    where: and(eq(supplier.id, id), isNull(supplier.deletedAt)),
  });
  if (!row) return null;

  const purchases = await db.query.purchase.findMany({
    where: eq(purchase.supplierId, id),
    orderBy: [desc(purchase.purchaseDate)],
    limit: 50,
  });

  return { supplier: row, purchases };
}
