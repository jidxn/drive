import { relations } from "drizzle-orm";
import { index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { product } from "./products";
import { appUser } from "./users";

/**
 * Server-side cart for signed-in buyers (`userId`) or guests (`guestId` cookie).
 * Postgres treats NULLs as distinct, so each unique constraint enforces
 * "one cart per user" and "one cart per guest".
 */
export const cart = pgTable(
  "cart",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .unique()
      .references(() => appUser.id, { onDelete: "cascade" }),
    guestId: text("guest_id").unique(),
    ...timestamps,
  },
  (table) => [index("cart_updated_at_idx").on(table.updatedAt)],
);

/** Live reference to products — prices are snapshotted onto `sale_item` at checkout. */
export const cartItem = pgTable(
  "cart_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => cart.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    ...timestamps,
  },
  (table) => [
    index("cart_item_cart_id_idx").on(table.cartId),
    unique("cart_item_cart_product_unique").on(table.cartId, table.productId),
  ],
);

export const cartRelations = relations(cart, ({ one, many }) => ({
  user: one(appUser, { fields: [cart.userId], references: [appUser.id] }),
  items: many(cartItem),
}));

export const cartItemRelations = relations(cartItem, ({ one }) => ({
  cart: one(cart, { fields: [cartItem.cartId], references: [cart.id] }),
  product: one(product, { fields: [cartItem.productId], references: [product.id] }),
}));
