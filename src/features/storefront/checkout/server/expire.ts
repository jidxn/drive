import "server-only";

import { and, eq, isNull, lt, sql } from "drizzle-orm";

import { db } from "@/shared/db";
import { sale } from "@/shared/db/schema";

const EXPIRY_MINUTES = 120;

/**
 * Cancels abandoned online Paystack orders still `pending` after 2 hours
 * (stock was never committed for them). Leaves pay-on-pickup orders untouched.
 */
export async function expireStalePendingOrders(olderThanMinutes = EXPIRY_MINUTES): Promise<number> {
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000);
  const expired = await db
    .update(sale)
    .set({
      status: "cancelled",
      paymentStatus: "cancelled",
      notes: sql`concat_ws(E'\n', ${sale.notes}, 'Expired automatically: unpaid Paystack checkout.')`,
    })
    .where(
      and(
        eq(sale.channel, "online"),
        eq(sale.paymentMethod, "paystack"),
        eq(sale.paymentStatus, "pending"),
        eq(sale.status, "pending"),
        isNull(sale.stockCommittedAt),
        lt(sale.createdAt, cutoff),
      ),
    )
    .returning({ id: sale.id });

  return expired.length;
}
