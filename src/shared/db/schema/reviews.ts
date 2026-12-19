import { relations } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { product } from "./products";
import { saleItem } from "./sales";
import { appUser } from "./users";

export const REVIEW_STATUSES = ["published", "hidden"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

/**
 * Verified-purchase product reviews. `saleItemId` proves the buyer purchased
 * the product. One review per (product, buyerUserId) — submitting again updates
 * the existing review. Staff with `reviews.moderate` can hide/publish/delete.
 */
export const review = pgTable(
  "review",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    saleItemId: uuid("sale_item_id")
      .notNull()
      .references(() => saleItem.id, { onDelete: "cascade" }),
    buyerUserId: uuid("buyer_user_id")
      .notNull()
      .references(() => appUser.id, { onDelete: "cascade" }),
    buyerName: text("buyer_name").notNull(),
    rating: integer("rating").notNull(),
    title: text("title"),
    body: text("body").notNull(),
    status: text("status", { enum: REVIEW_STATUSES }).notNull().default("published"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("review_product_id_idx").on(table.productId),
    index("review_status_idx").on(table.status),
    unique("review_product_buyer_unique").on(table.productId, table.buyerUserId),
  ],
);

export const reviewRelations = relations(review, ({ one }) => ({
  product: one(product, { fields: [review.productId], references: [product.id] }),
  saleItem: one(saleItem, { fields: [review.saleItemId], references: [saleItem.id] }),
  buyer: one(appUser, { fields: [review.buyerUserId], references: [appUser.id] }),
}));
