import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";

/**
 * Local mirror of a Neon Auth user, keyed by the Neon Auth user id (auth_uid).
 * Created on the first authenticated request (shared/authz/session.ts).
 *
 * Everyone who signs in, customers and staff alike, gets an app_user row.
 * A user is STAFF if and only if they have a staff_member row (schema/staff.ts).
 * Never infer staff-ness from anything else (email domain, custom claims…).
 */
export const appUser = pgTable(
  "app_user",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // UNIQUE already creates an index, so no separate index on auth_uid.
    authUid: text("auth_uid").notNull().unique(),
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    photoUrl: text("photo_url"),
    lastSignInAt: timestamp("last_sign_in_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [index("app_user_email_idx").on(table.email)],
);

export type AppUser = typeof appUser.$inferSelect;
export type NewAppUser = typeof appUser.$inferInsert;
