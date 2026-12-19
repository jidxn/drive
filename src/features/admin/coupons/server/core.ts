import "server-only";

import { and, eq, isNull, lt, or, sql } from "drizzle-orm";

import { db, type DbOrTx } from "@/shared/db";
import { coupon } from "@/shared/db/schema";

export function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

export type CouponValidationResult =
  { valid: true; couponId: string; code: string; discountAmountMinor: number } | { valid: false; error: string };

/**
 * Validates a code against an order subtotal (in minor units).
 * Enforced server-side at checkout; storefront only displays the result.
 */
export async function evaluateCoupon(
  code: string,
  subtotalMinor: number,
  tx: DbOrTx = db,
): Promise<CouponValidationResult> {
  const normalized = normalizeCode(code);
  if (!normalized) return { valid: false, error: "Enter a coupon code." };

  const record = await tx.query.coupon.findFirst({
    where: and(eq(coupon.code, normalized), isNull(coupon.deletedAt)),
  });

  if (!record || !record.isActive) return { valid: false, error: "That coupon code isn't valid." };

  const now = new Date();
  if (record.startsAt && record.startsAt > now) {
    return { valid: false, error: "That coupon isn't active yet." };
  }
  if (record.expiresAt && record.expiresAt < now) {
    return { valid: false, error: "That coupon has expired." };
  }
  if (record.maxRedemptions !== null && record.redemptionCount >= record.maxRedemptions) {
    return { valid: false, error: "That coupon has reached its redemption limit." };
  }
  if (subtotalMinor < record.minOrderAmountMinor) {
    return { valid: false, error: "Your order doesn't meet this coupon's minimum amount." };
  }

  const discountAmountMinor =
    record.discountType === "percentage"
      ? Math.round((subtotalMinor * Math.min(record.discountValue, 100)) / 100)
      : Math.min(record.discountValue, subtotalMinor);

  return { valid: true, couponId: record.id, code: record.code, discountAmountMinor };
}

/** Atomically consumes one redemption, respecting maxRedemptions under concurrency. */
export async function redeemCoupon(tx: DbOrTx, couponId: string): Promise<boolean> {
  const [row] = await tx
    .update(coupon)
    .set({ redemptionCount: sql`${coupon.redemptionCount} + 1` })
    .where(
      and(
        eq(coupon.id, couponId),
        or(isNull(coupon.maxRedemptions), lt(coupon.redemptionCount, coupon.maxRedemptions)),
      ),
    )
    .returning({ id: coupon.id });
  return !!row;
}
