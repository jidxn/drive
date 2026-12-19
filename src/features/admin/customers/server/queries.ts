import "server-only";

import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/shared/db";
import { customer, sale, serviceBooking } from "@/shared/db/schema";

export async function listCustomers() {
  const rows = await db
    .select({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      customerType: customer.customerType,
      notes: customer.notes,
      hasAccount: sql<boolean>`${customer.userId} IS NOT NULL`,
      createdAt: customer.createdAt,
      orderCount: sql<number>`coalesce(count(${sale.id}) filter (where ${sale.status} <> 'cancelled'), 0)::int`,
      totalSpentMinor: sql<number>`coalesce(sum(${sale.totalAmountMinor}) filter (where ${sale.paymentStatus} = 'paid'), 0)::int`,
    })
    .from(customer)
    .leftJoin(sale, eq(sale.customerId, customer.id))
    .where(isNull(customer.deletedAt))
    .groupBy(customer.id)
    .orderBy(desc(customer.createdAt));

  return rows;
}

export type CustomerListItem = Awaited<ReturnType<typeof listCustomers>>[number];

export async function getCustomerById(id: string) {
  const row = await db.query.customer.findFirst({
    where: and(eq(customer.id, id), isNull(customer.deletedAt)),
  });
  if (!row) return null;

  const [sales, bookings] = await Promise.all([
    db.query.sale.findMany({
      where: eq(sale.customerId, id),
      orderBy: [desc(sale.saleDate)],
      limit: 50,
    }),
    db.query.serviceBooking.findMany({
      where: eq(serviceBooking.customerId, id),
      orderBy: [desc(serviceBooking.scheduledAt)],
      limit: 50,
    }),
  ]);

  return { customer: row, sales, bookings };
}
