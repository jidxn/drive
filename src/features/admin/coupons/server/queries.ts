import "server-only";

import { desc, isNull } from "drizzle-orm";

import { db } from "@/shared/db";
import { coupon } from "@/shared/db/schema";

export async function listCoupons() {
  return db.query.coupon.findMany({
    where: isNull(coupon.deletedAt),
    orderBy: [desc(coupon.createdAt)],
  });
}

export type CouponListItem = Awaited<ReturnType<typeof listCoupons>>[number];
