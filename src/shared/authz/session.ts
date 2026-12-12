import "server-only";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/shared/db";
import { appUser } from "@/shared/db/schema";
import { getSession } from "@/shared/lib/auth/server";

export type CurrentUser = {
  /** Our app_user id (uuid). Use this for foreign keys. */
  id: string;
  /** Neon Auth user id (neon_auth.user.id). */
  authUid: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  photoUrl: string | null;
  emailVerified: boolean;
};

/**
 * The signed-in user (customer or staff), or null. Verifies the session with
 * Neon Auth (not just that a cookie exists) and makes sure our `app_user`
 * mirror row exists. Cached per request, so call it freely.
 *
 * Profile fields we own (phone, later addresses…) live in app_user. Identity
 * fields (email, verification) come from Neon Auth.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const { data: session } = await getSession();
  const authUser = session?.user;
  if (!authUser) return null;

  let row = await db.query.appUser.findFirst({ where: eq(appUser.authUid, authUser.id) });
  if (!row) {
    // First request after sign-up. onConflictDoNothing covers two parallel first requests.
    await db
      .insert(appUser)
      .values({
        authUid: authUser.id,
        email: authUser.email,
        name: authUser.name || null,
        photoUrl: authUser.image ?? null,
        lastSignInAt: new Date(),
      })
      .onConflictDoNothing({ target: appUser.authUid });
    row = await db.query.appUser.findFirst({ where: eq(appUser.authUid, authUser.id) });
    if (!row) throw new Error("Could not create app_user row");
  } else if (row.email !== authUser.email) {
    // Keep the mirror's email in step with Neon Auth.
    await db.update(appUser).set({ email: authUser.email }).where(eq(appUser.id, row.id));
  }

  return {
    id: row.id,
    authUid: row.authUid,
    name: row.name || authUser.name || null,
    email: authUser.email,
    phone: row.phone,
    photoUrl: row.photoUrl ?? authUser.image ?? null,
    emailVerified: authUser.emailVerified,
  };
});

/** For pages: the current user, or redirect to sign-in and come back to `returnTo`. */
export async function requireUserPage(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return user;
}
