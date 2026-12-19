import { boolean, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";

export const coupon = pgTable(
  "coupon",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    discountType: text("discount_type", { enum: ["percentage", "fixed"] })
      .notNull()
      .default("percentage"),
    /** percentage: 0-100; fixed: integer minor units (e.g. pesewas/cents). */
    discountValue: integer("discount_value").notNull(),
    /** Minimum order subtotal in minor units. */
    minOrderAmountMinor: integer("min_order_amount_minor").notNull().default(0),
    /** null = unlimited */
    maxRedemptions: integer("max_redemptions"),
    redemptionCount: integer("redemption_count").notNull().default(0),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index("coupon_is_active_idx").on(table.isActive)],
);
