import { relations } from "drizzle-orm";
import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";
import { sale } from "./sales";
import { appUser } from "./users";

/**
 * A customer record — created by staff, by storefront checkout (guest or
 * signed-in), or by a service booking. `userId` links it to `app_user` when
 * the customer has an account (one customer row per account).
 */
export const customer = pgTable(
  "customer",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .unique()
      .references(() => appUser.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    address: text("address"),
    city: text("city"),
    customerType: text("customer_type", { enum: ["individual", "business"] })
      .notNull()
      .default("individual"),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("customer_name_idx").on(table.name),
    index("customer_email_idx").on(table.email),
    index("customer_phone_idx").on(table.phone),
  ],
);

export const customerRelations = relations(customer, ({ one, many }) => ({
  user: one(appUser, { fields: [customer.userId], references: [appUser.id] }),
  sales: many(sale),
}));
