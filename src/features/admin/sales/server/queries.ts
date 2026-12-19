import "server-only";

import { asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/shared/db";
import { customer, sale, saleItem } from "@/shared/db/schema";

export async function listSalesWithCounts() {
  return db
    .select({
      id: sale.id,
      saleNumber: sale.saleNumber,
      customerName: sale.customerName,
      customerPhone: sale.customerPhone,
      channel: sale.channel,
      fulfilment: sale.fulfilment,
      status: sale.status,
      paymentStatus: sale.paymentStatus,
      totalAmountMinor: sale.totalAmountMinor,
      balanceMinor: sale.balanceMinor,
      saleDate: sale.saleDate,
      createdAt: sale.createdAt,
      itemCount: sql<number>`(select coalesce(sum(${saleItem.quantity}), 0)::int from ${saleItem} where ${saleItem.saleId} = ${sale.id})`,
    })
    .from(sale)
    .orderBy(desc(sale.createdAt))
    .limit(2000);
}

export async function getSaleById(saleId: string) {
  if (!z.uuid().safeParse(saleId).success) return null;
  return db.query.sale.findFirst({
    where: eq(sale.id, saleId),
    with: { items: true, customer: true },
  });
}

export async function listOrdersForBuyer(buyerUserId: string, customerId?: string | null) {
  return db.query.sale.findMany({
    where: customerId
      ? or(eq(sale.buyerUserId, buyerUserId), eq(sale.customerId, customerId))
      : eq(sale.buyerUserId, buyerUserId),
    orderBy: [desc(sale.createdAt)],
    with: { items: { with: { product: { columns: { id: true, name: true, slug: true } } } } },
  });
}

export async function listCustomerOptions() {
  return db.query.customer.findMany({
    where: isNull(customer.deletedAt),
    orderBy: [asc(customer.name)],
    columns: { id: true, name: true, phone: true },
    limit: 500,
  });
}
