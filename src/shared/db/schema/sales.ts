import { relations } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { coupon } from "./coupons";
import { customer } from "./customers";
import { product } from "./products";
import { appUser } from "./users";

export const SALE_CHANNELS = ["online", "walk_in", "workshop"] as const;
export const FULFILMENT_METHODS = ["delivery", "pickup", "workshop"] as const;
export const SALE_STATUSES = [
  "pending",
  "processing",
  "ready",
  "shipped",
  "completed",
  "cancelled",
  "refunded",
] as const;
export const PAYMENT_STATUSES = ["pending", "partial", "paid", "overdue", "cancelled", "refunded"] as const;
export const PAYMENT_METHODS = ["paystack", "cash", "mobile_money", "card", "bank_transfer", "other"] as const;

/**
 * A sale = an order (online checkout, walk-in POS, or workshop billing).
 * All monetary amounts are integer MINOR units (pesewas, kobo, cents).
 */
export const sale = pgTable(
  "sale",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    saleNumber: text("sale_number").notNull().unique(),
    channel: text("channel", { enum: SALE_CHANNELS }).notNull().default("walk_in"),
    fulfilment: text("fulfilment", { enum: FULFILMENT_METHODS }).notNull().default("pickup"),
    status: text("status", { enum: SALE_STATUSES }).notNull().default("pending"),
    customerId: uuid("customer_id").references(() => customer.id, { onDelete: "set null" }),
    /** app_user.id of the signed-in buyer (null for guests / walk-ins). */
    buyerUserId: uuid("buyer_user_id").references(() => appUser.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email"),
    customerPhone: text("customer_phone"),
    deliveryAddress: text("delivery_address"),
    deliveryCity: text("delivery_city"),
    saleDate: timestamp("sale_date", { withTimezone: true }).notNull(),
    paystackReference: text("paystack_reference").unique(),
    couponId: uuid("coupon_id").references(() => coupon.id, { onDelete: "set null" }),
    subtotalMinor: integer("subtotal_minor").notNull().default(0),
    discountAmountMinor: integer("discount_amount_minor").notNull().default(0),
    deliveryFeeMinor: integer("delivery_fee_minor").notNull().default(0),
    taxAmountMinor: integer("tax_amount_minor").notNull().default(0),
    totalAmountMinor: integer("total_amount_minor").notNull().default(0),
    balanceMinor: integer("balance_minor").notNull().default(0),
    paymentStatus: text("payment_status", { enum: PAYMENT_STATUSES }).notNull().default("pending"),
    paymentMethod: text("payment_method", { enum: PAYMENT_METHODS }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /** Unguessable token allowing guests to view their order at /shop/order/[number]?t=… */
    accessToken: text("access_token")
      .notNull()
      .$defaultFn(() => crypto.randomUUID().replace(/-/g, "")),
    /** Set once stock has been decremented — guards against double-decrement. */
    stockCommittedAt: timestamp("stock_committed_at", { withTimezone: true }),
    notes: text("notes"),
    ...timestamps,
  },
  (table) => [
    index("sale_customer_id_idx").on(table.customerId),
    index("sale_buyer_user_id_idx").on(table.buyerUserId),
    index("sale_sale_date_idx").on(table.saleDate),
    index("sale_status_idx").on(table.status),
    index("sale_payment_status_idx").on(table.paymentStatus),
    index("sale_channel_idx").on(table.channel),
  ],
);

export const saleItem = pgTable(
  "sale_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    saleId: uuid("sale_id")
      .notNull()
      .references(() => sale.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => product.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    productCode: text("product_code"),
    productSku: text("product_sku").notNull(),
    quantity: integer("quantity").notNull(),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    /** Cost snapshot at time of sale, for accurate profit reporting. */
    unitCostMinor: integer("unit_cost_minor").notNull().default(0),
    subtotalMinor: integer("subtotal_minor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("sale_item_sale_id_idx").on(table.saleId), index("sale_item_product_id_idx").on(table.productId)],
);

export const saleRelations = relations(sale, ({ one, many }) => ({
  customer: one(customer, { fields: [sale.customerId], references: [customer.id] }),
  buyer: one(appUser, { fields: [sale.buyerUserId], references: [appUser.id] }),
  coupon: one(coupon, { fields: [sale.couponId], references: [coupon.id] }),
  items: many(saleItem),
}));

export const saleItemRelations = relations(saleItem, ({ one }) => ({
  sale: one(sale, { fields: [saleItem.saleId], references: [sale.id] }),
  product: one(product, { fields: [saleItem.productId], references: [product.id] }),
}));
