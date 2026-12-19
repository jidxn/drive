import "server-only";

import { and, desc, eq, isNull, ne } from "drizzle-orm";

import { getCurrentUser } from "@/shared/authz/session";
import { db } from "@/shared/db";
import { product, review, sale, saleItem } from "@/shared/db/schema";

export async function getProductReviewsData(productId: string) {
  const [reviews, user] = await Promise.all([
    db.query.review.findMany({
      where: and(eq(review.productId, productId), eq(review.status, "published"), isNull(review.deletedAt)),
      orderBy: [desc(review.createdAt)],
    }),
    getCurrentUser(),
  ]);

  let canReview = false;
  let myReview: { rating: number; title: string | null; body: string; status: "published" | "hidden" } | null = null;

  if (user) {
    const [verifiedPurchase, existing] = await Promise.all([
      db
        .select({ saleItemId: saleItem.id })
        .from(saleItem)
        .innerJoin(sale, eq(sale.id, saleItem.saleId))
        .where(
          and(
            eq(saleItem.productId, productId),
            eq(sale.buyerUserId, user.id),
            ne(sale.status, "cancelled"),
            ne(sale.status, "refunded"),
          ),
        )
        .limit(1),
      db.query.review.findFirst({
        where: and(eq(review.productId, productId), eq(review.buyerUserId, user.id), isNull(review.deletedAt)),
        columns: { rating: true, title: true, body: true, status: true },
      }),
    ]);
    canReview = verifiedPurchase.length > 0;
    myReview = existing ?? null;
  }

  const count = reviews.length;
  const average = count > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / count : 0;

  return {
    reviews,
    count,
    average,
    signedIn: !!user,
    canReview,
    myReview,
  };
}

export async function listAllReviewsForAdmin() {
  return db
    .select({
      id: review.id,
      productId: review.productId,
      productName: product.name,
      productSlug: product.slug,
      buyerName: review.buyerName,
      rating: review.rating,
      title: review.title,
      body: review.body,
      status: review.status,
      createdAt: review.createdAt,
    })
    .from(review)
    .innerJoin(product, eq(product.id, review.productId))
    .where(isNull(review.deletedAt))
    .orderBy(desc(review.createdAt));
}

export type AdminReviewItem = Awaited<ReturnType<typeof listAllReviewsForAdmin>>[number];
