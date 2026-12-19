"use server";

import { and, eq, isNull, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { requireCan, requireUser } from "@/shared/authz/can";
import { db } from "@/shared/db";
import { product, review, REVIEW_STATUSES, sale, saleItem } from "@/shared/db/schema";

import { submitReviewSchema, type SubmitReviewInput } from "./schema";

type ActionResult = { ok: true } | { ok: false; error: string };

export async function submitReviewAction(input: SubmitReviewInput): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return { ok: false, error: auth.error };

  const parsed = submitReviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review." };

  const { productId, rating, title, body } = parsed.data;

  const [verified] = await db
    .select({ saleItemId: saleItem.id })
    .from(saleItem)
    .innerJoin(sale, eq(sale.id, saleItem.saleId))
    .where(
      and(
        eq(saleItem.productId, productId),
        eq(sale.buyerUserId, auth.user.id),
        ne(sale.status, "cancelled"),
        ne(sale.status, "refunded"),
      ),
    )
    .limit(1);

  if (!verified) {
    return { ok: false, error: "Only verified buyers who purchased this part can leave a review." };
  }

  const buyerName = auth.user.name || auth.user.email?.split("@")[0] || "Verified buyer";

  await db
    .insert(review)
    .values({
      productId,
      saleItemId: verified.saleItemId,
      buyerUserId: auth.user.id,
      buyerName,
      rating,
      title,
      body,
      status: "published",
    })
    .onConflictDoUpdate({
      target: [review.productId, review.buyerUserId],
      set: {
        rating,
        title,
        body,
        buyerName,
        deletedAt: null,
        updatedAt: new Date(),
      },
    });

  const prod = await db.query.product.findFirst({ where: eq(product.id, productId), columns: { slug: true } });
  if (prod) revalidatePath(`/shop/p/${prod.slug}`);
  revalidatePath("/admin/reviews");
  return { ok: true };
}

export async function setReviewStatusAction(
  id: string,
  status: (typeof REVIEW_STATUSES)[number],
): Promise<ActionResult> {
  const auth = await requireCan("reviews.moderate");
  if (!auth.ok) return { ok: false, error: auth.error };
  if (!REVIEW_STATUSES.includes(status)) return { ok: false, error: "Invalid status." };

  const [updated] = await db
    .update(review)
    .set({ status })
    .where(and(eq(review.id, id), isNull(review.deletedAt)))
    .returning({ productId: review.productId });
  if (!updated) return { ok: false, error: "Review not found." };

  const prod = await db.query.product.findFirst({ where: eq(product.id, updated.productId), columns: { slug: true } });
  if (prod) revalidatePath(`/shop/p/${prod.slug}`);
  revalidatePath("/admin/reviews");
  return { ok: true };
}

export async function deleteReviewAction(id: string): Promise<ActionResult> {
  const auth = await requireCan("reviews.moderate");
  if (!auth.ok) return { ok: false, error: auth.error };

  const [deleted] = await db
    .update(review)
    .set({ deletedAt: new Date() })
    .where(and(eq(review.id, id), isNull(review.deletedAt)))
    .returning({ productId: review.productId });
  if (!deleted) return { ok: false, error: "Review not found." };

  const prod = await db.query.product.findFirst({ where: eq(product.id, deleted.productId), columns: { slug: true } });
  if (prod) revalidatePath(`/shop/p/${prod.slug}`);
  revalidatePath("/admin/reviews");
  return { ok: true };
}
