import { relations } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { product } from "./products";
import { supplier } from "./suppliers";

export const PURCHASE_STATUSES = ["draft", "ordered", "shipped", "received", "cancelled"] as const;
export const PURCHASE_PAYMENT_STATUSES = ["pending", "partial", "paid", "overdue", "cancelled"] as const;

export const purchase = pgTable(
  "purchase",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    purchaseNumber: text("purchase_number").notNull().unique(),
    supplierId: uuid("supplier_id").references(() => supplier.id, { onDelete: "set null" }),
    supplierName: text("supplier_name").notNull(),
    purchaseDate: timestamp("purchase_date", { withTimezone: true }).notNull(),
    eta: timestamp("eta", { withTimezone: true }),
    deliveryDate: timestamp("delivery_date", { withTimezone: true }),
    shippingCostMinor: integer("shipping_cost_minor").notNull().default(0),
    discountAmountMinor: integer("discount_amount_minor").notNull().default(0),
    totalAmountMinor: integer("total_amount_minor").notNull().default(0),
    paymentStatus: text("payment_status", { enum: PURCHASE_PAYMENT_STATUSES }).notNull().default("pending"),
    purchaseStatus: text("purchase_status", { enum: PURCHASE_STATUSES }).notNull().default("draft"),
    /** Set once received stock has been added to inventory — guards against double-receive. */
    stockReceivedAt: timestamp("stock_received_at", { withTimezone: true }),
    notes: text("notes"),
    ...timestamps,
  },
  (table) => [
    index("purchase_supplier_id_idx").on(table.supplierId),
    index("purchase_purchase_date_idx").on(table.purchaseDate),
    index("purchase_payment_status_idx").on(table.paymentStatus),
    index("purchase_purchase_status_idx").on(table.purchaseStatus),
  ],
);

export const purchaseItem = pgTable(
  "purchase_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    purchaseId: uuid("purchase_id")
      .notNull()
      .references(() => purchase.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => product.id, { onDelete: "set null" }),
    productName: text("product_name").notNull(),
    productCode: text("product_code"),
    productSku: text("product_sku").notNull(),
    quantity: integer("quantity").notNull(),
    unitCostMinor: integer("unit_cost_minor").notNull(),
    subtotalMinor: integer("subtotal_minor").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("purchase_item_purchase_id_idx").on(table.purchaseId),
    index("purchase_item_product_id_idx").on(table.productId),
  ],
);

export const purchaseRelations = relations(purchase, ({ one, many }) => ({
  supplier: one(supplier, { fields: [purchase.supplierId], references: [supplier.id] }),
  items: many(purchaseItem),
}));

export const purchaseItemRelations = relations(purchaseItem, ({ one }) => ({
  purchase: one(purchase, { fields: [purchaseItem.purchaseId], references: [purchase.id] }),
  product: one(product, { fields: [purchaseItem.productId], references: [product.id] }),
}));
