import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";

export const EXPENSE_CATEGORIES = ["tax", "bills", "salaries", "rent", "marketing", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

/**
 * General business expenditure not tied to a purchase order — taxes, bills,
 * salaries, rent, marketing, etc. All amounts are integer MINOR units.
 */
export const expense = pgTable(
  "expense",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    category: text("category", { enum: EXPENSE_CATEGORIES }).notNull().default("other"),
    description: text("description").notNull(),
    amountMinor: integer("amount_minor").notNull(),
    expenseDate: timestamp("expense_date", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    index("expense_expense_date_idx").on(table.expenseDate),
    index("expense_category_idx").on(table.category),
  ],
);

/**
 * Non-sale revenue — e.g. service fees, affiliate payouts, refunds received,
 * consulting income. All amounts are integer MINOR units.
 */
export const income = pgTable(
  "income",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: text("source").notNull(),
    description: text("description"),
    amountMinor: integer("amount_minor").notNull(),
    incomeDate: timestamp("income_date", { withTimezone: true }).notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index("income_income_date_idx").on(table.incomeDate)],
);
