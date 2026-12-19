"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireCan } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { coupon } from "@/shared/db/schema";

import { couponSchema, type CouponInput } from "./schema";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export async function createCouponAction(input: CouponInput): Promise<ActionResult<{ id: string }>> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const parsed = couponSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid coupon." };

  const d = parsed.data;
  const startsAt = d.startsAt ? new Date(d.startsAt) : null;
  const expiresAt = d.expiresAt ? new Date(d.expiresAt) : null;
  if (startsAt && Number.isNaN(startsAt.getTime())) return { ok: false, error: "Invalid start date." };
  if (expiresAt && Number.isNaN(expiresAt.getTime())) return { ok: false, error: "Invalid expiry date." };

  try {
    const [created] = await db
      .insert(coupon)
      .values({
        code: d.code,
        discountType: d.discountType,
        discountValue: d.discountValue,
        minOrderAmountMinor: d.minOrderAmountMinor,
        maxRedemptions: d.maxRedemptions,
        startsAt,
        expiresAt,
        isActive: d.isActive,
      })
      .returning({ id: coupon.id });

    revalidatePath("/admin/finance/coupons");
    revalidatePath("/admin/finance");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique") || msg.includes("23505")) {
      return { ok: false, error: `Coupon code "${d.code}" already exists.` };
    }
    throw err;
  }
}

export async function toggleCouponActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const [updated] = await db
    .update(coupon)
    .set({ isActive })
    .where(and(eq(coupon.id, id), isNull(coupon.deletedAt)))
    .returning({ id: coupon.id });
  if (!updated) return { ok: false, error: "Coupon not found." };

  revalidatePath("/admin/finance/coupons");
  revalidatePath("/admin/finance");
  return { ok: true };
}

export async function deleteCouponAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("finance.manage");
  if (!auth.ok) return { ok: false, error: auth.error };
  const [deleted] = await db
    .update(coupon)
    .set({ deletedAt: new Date(), isActive: false })
    .where(and(eq(coupon.id, id), isNull(coupon.deletedAt)))
    .returning({ id: coupon.id });
  if (!deleted) return { ok: false, error: "Coupon not found." };

  revalidatePath("/admin/finance/coupons");
  revalidatePath("/admin/finance");
  return { ok: true };
}
