import "server-only";

import { eq, sql } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";

import { redeemCoupon } from "@/features/admin/coupons/server/core";
import { InsufficientStockError } from "@/features/admin/inventory/server/stock";
import { commitSaleStock } from "@/features/admin/sales/server/core";
import { db } from "@/shared/db";
import { cart, cartItem, sale } from "@/shared/db/schema";
import { notifyOrderConfirmed } from "@/shared/lib/notifications/dispatch";
import { verifyTransaction } from "@/shared/lib/paystack";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export type CompletionResult =
  | { ok: true; saleId: string; saleNumber: string; accessToken: string; alreadyPaid: boolean }
  | { ok: false; error: string; retryable: boolean };

/**
 * Idempotent payment completion called by both the Paystack webhook and
 * /shop/order/processing — whichever arrives first wins; the second is a no-op.
 */
export async function completeOnlinePayment(reference: string): Promise<CompletionResult> {
  const order = await db.query.sale.findFirst({ where: eq(sale.paystackReference, reference) });
  if (!order) return { ok: false, error: "Order not found for this payment.", retryable: false };

  if (order.paymentStatus === "paid") {
    return {
      ok: true,
      saleId: order.id,
      saleNumber: order.saleNumber,
      accessToken: order.accessToken,
      alreadyPaid: true,
    };
  }

  const verified = await verifyTransaction(reference);
  if (!verified.ok) return { ok: false, error: verified.error, retryable: true };
  if (verified.data.status !== "success") {
    return { ok: false, error: `Payment ${verified.data.status}.`, retryable: false };
  }

  const currency = (await getStoreSettingsUncached()).currency.toUpperCase();
  if (verified.data.amount !== order.totalAmountMinor || verified.data.currency.toUpperCase() !== currency) {
    console.error("[completeOnlinePayment] amount/currency mismatch", {
      reference,
      expected: order.totalAmountMinor,
      got: verified.data.amount,
      currency: verified.data.currency,
    });
    return { ok: false, error: "Payment amount mismatch. Please contact support.", retryable: false };
  }

  let stockShortfall = false;
  const transitioned = await db.transaction(async (tx) => {
    const [claimed] = await tx
      .update(sale)
      .set({
        paymentStatus: "paid",
        paymentMethod: "paystack",
        status: "processing",
        balanceMinor: 0,
        paidAt: new Date(),
      })
      .where(sql`${sale.id} = ${order.id} AND ${sale.paymentStatus} <> 'paid'`)
      .returning({ id: sale.id });
    if (!claimed) return false;

    try {
      await tx.transaction(async (inner) => {
        await commitSaleStock(inner, order.id, null);
      });
    } catch (err) {
      if (!(err instanceof InsufficientStockError)) throw err;
      stockShortfall = true;
      await tx
        .update(sale)
        .set({
          notes: sql`concat_ws(E'\n', ${sale.notes}, '⚠ STOCK SHORTFALL at payment time — review before fulfilling.')`,
        })
        .where(eq(sale.id, order.id));
    }

    if (order.couponId) await redeemCoupon(tx, order.couponId);

    if (order.buyerUserId) {
      const c = await tx.query.cart.findFirst({
        where: eq(cart.userId, order.buyerUserId),
        columns: { id: true },
      });
      if (c) await tx.delete(cartItem).where(eq(cartItem.cartId, c.id));
    }
    return true;
  });

  if (transitioned) {
    if (stockShortfall) console.warn("[completeOnlinePayment] stock shortfall on", order.saleNumber);
    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    updateTag("catalog");
    after(() => notifyOrderConfirmed(order.id));
  }

  return {
    ok: true,
    saleId: order.id,
    saleNumber: order.saleNumber,
    accessToken: order.accessToken,
    alreadyPaid: !transitioned,
  };
}
