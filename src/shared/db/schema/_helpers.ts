import { timestamp } from "drizzle-orm/pg-core";

/**
 * created_at / updated_at for every table. Stored as `timestamptz`, so values
 * are absolute instants whatever the server or database timezone is.
 * (The old app used plain `timestamp`, which silently assumes UTC.)
 */
export const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};
