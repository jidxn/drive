import { relations, sql } from "drizzle-orm";
import { boolean, index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { productFitment } from "./vehicles";

/**
 * Money columns are integer MINOR units (pesewas, kobo, cents — see shared/config/currencies.ts).
 * `quantity` is the on-hand stock count; every change to it must also write
 * an inventory_log row (see features/admin/inventory/server/stock.ts).
 */
export const product = pgTable(
  "product",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    /** URL slug for /shop/p/[slug]. Unique. */
    slug: text("slug").notNull().unique(),
    sku: text("sku").notNull().unique(),
    /** Optional internal/barcode code. */
    code: text("code").unique(),
    /** Manufacturer part number, e.g. "0 986 494 524". */
    partNumber: text("part_number"),
    /** OEM / cross-reference numbers this part replaces. */
    oemNumbers: text("oem_numbers")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    brand: text("brand"),
    model: text("model"),
    description: text("description"),
    condition: text("condition", { enum: ["new", "used", "refurbished"] })
      .notNull()
      .default("new"),
    warrantyMonths: integer("warranty_months"),
    weightGrams: integer("weight_grams"),
    quantity: integer("quantity").notNull().default(0),
    restockLevel: integer("restock_level").notNull().default(10),
    costPriceMinor: integer("cost_price_minor").notNull().default(0),
    sellingPriceMinor: integer("selling_price_minor").notNull().default(0),
    /** Optional "was" price shown struck-through on the storefront. */
    compareAtPriceMinor: integer("compare_at_price_minor"),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    /** Universal parts (wipers, oils, bulbs…) skip vehicle fitment filtering. */
    isUniversal: boolean("is_universal").notNull().default(false),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("product_name_idx").on(table.name),
    index("product_part_number_idx").on(table.partNumber),
    index("product_brand_idx").on(table.brand),
    index("product_is_active_idx").on(table.isActive),
    index("product_is_featured_idx").on(table.isFeatured),
  ],
);

export const category = pgTable(
  "category",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    /** lucide icon name used on the storefront category chips. */
    icon: text("icon"),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (table) => [index("category_sort_order_idx").on(table.sortOrder)],
);

/** Product images stored in Neon Object Storage (object key only; presigned on read). */
export const image = pgTable(
  "image",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fileKey: text("file_key").notNull(),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").notNull().default(false),
    alt: text("alt"),
    ...timestamps,
  },
  (table) => [index("image_product_id_idx").on(table.productId), index("image_is_primary_idx").on(table.isPrimary)],
);

// m2m junction between products and categories
export const productCategory = pgTable(
  "product_category",
  {
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => category.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.productId, table.categoryId] }),
    index("product_category_product_id_idx").on(table.productId),
    index("product_category_category_id_idx").on(table.categoryId),
  ],
);

export const INVENTORY_REASONS = [
  "sale",
  "sale_cancelled",
  "purchase_received",
  "adjustment",
  "stock_take",
  "damaged",
  "returned",
  "work_order",
  "initial",
] as const;

/** Audit trail for every stock change. */
export const inventoryLog = pgTable(
  "inventory_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    delta: integer("delta").notNull(),
    /** Stock level after this change was applied. */
    balanceAfter: integer("balance_after"),
    reason: text("reason", { enum: INVENTORY_REASONS }).notNull(),
    note: text("note"),
    /** e.g. "sale", "purchase", "work_order" + the row id it came from. */
    referenceType: text("reference_type"),
    referenceId: text("reference_id"),
    /** app_user.id of the staff member, or null for system/storefront changes. */
    actorUserId: uuid("actor_user_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("inventory_log_product_id_idx").on(table.productId),
    index("inventory_log_created_at_idx").on(table.createdAt),
  ],
);

export const productRelations = relations(product, ({ many }) => ({
  images: many(image),
  productCategories: many(productCategory),
  inventoryLogs: many(inventoryLog),
  fitments: many(productFitment),
}));

export const categoryRelations = relations(category, ({ many }) => ({
  productCategories: many(productCategory),
}));

export const imageRelations = relations(image, ({ one }) => ({
  product: one(product, { fields: [image.productId], references: [product.id] }),
}));

export const productCategoryRelations = relations(productCategory, ({ one }) => ({
  product: one(product, { fields: [productCategory.productId], references: [product.id] }),
  category: one(category, { fields: [productCategory.categoryId], references: [category.id] }),
}));

export const inventoryLogRelations = relations(inventoryLog, ({ one }) => ({
  product: one(product, { fields: [inventoryLog.productId], references: [product.id] }),
}));
