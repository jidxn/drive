import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "./_helpers";

/**
 * Local mirror of a Firebase Auth user, keyed by the Firebase UID.
 * Upserted on sign-in and lazily on the first authenticated request (Step 4).
 *
 * Everyone who signs in, customers and staff alike, gets an app_user row.
 * A user is STAFF if and only if they have a staff_member row (Step 5).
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
