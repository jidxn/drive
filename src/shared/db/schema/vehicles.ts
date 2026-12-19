import { relations } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { product } from "./products";

/** Reference data: vehicle makes (Toyota, Honda, …). */
export const vehicleMake = pgTable("vehicle_make", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  ...timestamps,
});

/** Reference data: models per make (Corolla, Civic, …). */
export const vehicleModel = pgTable(
  "vehicle_model",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    makeId: uuid("make_id")
      .notNull()
      .references(() => vehicleMake.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    ...timestamps,
  },
  (table) => [
    index("vehicle_model_make_id_idx").on(table.makeId),
    unique("vehicle_model_make_slug_unique").on(table.makeId, table.slug),
  ],
);

/**
 * Which vehicles a part fits. Deliberately range-based (make + optional
 * model + year range + optional engine) rather than a full variant catalog,
 * so staff can enter fitment quickly and "Fits your 2017 Corolla 1.8" is a
 * simple query. A product with no fitment rows and isUniversal = false is
 * shown without a fit badge; isUniversal = true always "fits".
 */
export const productFitment = pgTable(
  "product_fitment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
      .notNull()
      .references(() => product.id, { onDelete: "cascade" }),
    makeId: uuid("make_id")
      .notNull()
      .references(() => vehicleMake.id, { onDelete: "cascade" }),
    /** null = all models of the make */
    modelId: uuid("model_id").references(() => vehicleModel.id, { onDelete: "cascade" }),
    yearFrom: integer("year_from"),
    yearTo: integer("year_to"),
    /** Free text, e.g. "1.8L 2ZR-FE". null = all engines. */
    engine: text("engine"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("product_fitment_product_id_idx").on(table.productId),
    index("product_fitment_lookup_idx").on(table.makeId, table.modelId),
  ],
);

export const vehicleMakeRelations = relations(vehicleMake, ({ many }) => ({
  models: many(vehicleModel),
}));

export const vehicleModelRelations = relations(vehicleModel, ({ one }) => ({
  make: one(vehicleMake, { fields: [vehicleModel.makeId], references: [vehicleMake.id] }),
}));

export const productFitmentRelations = relations(productFitment, ({ one }) => ({
  product: one(product, { fields: [productFitment.productId], references: [product.id] }),
  make: one(vehicleMake, { fields: [productFitment.makeId], references: [vehicleMake.id] }),
  model: one(vehicleModel, { fields: [productFitment.modelId], references: [vehicleModel.id] }),
}));
