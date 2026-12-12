import "server-only";

import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/shared/db";
import { appUser, staffMember } from "@/shared/db/schema";
import { getSession } from "@/shared/lib/auth/server";

import type { PermissionKey, RoleName } from "./permissions";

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
 * mirror row exists. Cached per request (per `fresh` value), so call it freely.
 *
 * `fresh: true` skips the signed session-cookie cache and asks Neon, so a
 * session revoked in the last minute is refused. Staff guards in server
 * actions use it.
 *
 * Profile fields we own (phone, later addresses…) live in app_user. Identity
 * fields (email, verification) come from Neon Auth.
 */
export const getCurrentUser = cache(async (fresh: boolean = false): Promise<CurrentUser | null> => {
  const { data: session } = await getSession({ fresh });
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

export type StaffContext = {
  user: CurrentUser;
  staffId: string;
  role: RoleName;
  jobTitle: string | null;
  permissions: ReadonlySet<PermissionKey>;
};

/**
 * Staff membership and effective permissions for the signed-in user, or null
 * for customers and signed-out visitors. Staff-ness comes ONLY from a
 * staff_member row. Cached per request.
 */
export const getStaffContext = cache(async (fresh: boolean = false): Promise<StaffContext | null> => {
  const user = await getCurrentUser(fresh);
  if (!user) return null;

  const member = await db.query.staffMember.findFirst({
    where: eq(staffMember.userId, user.id),
    with: { role: { with: { rolePermissions: { with: { permission: { columns: { key: true } } } } } } },
  });
  if (!member) return null;

  return {
    user,
    staffId: member.id,
    role: member.role.name,
    jobTitle: member.jobTitle,
    permissions: new Set(member.role.rolePermissions.map((rp) => rp.permission.key)),
  };
});

// ─── Page guards (redirect / 404) ────────────────────────────────────────

/** For pages: the current user, or redirect to sign-in and come back to `returnTo`. */
export async function requireUserPage(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/**
 * For admin pages. Signed out: go to sign-in. Signed in but not staff (or
 * missing `permission`): 404, so the admin area doesn't reveal itself.
 */
export async function requireStaffPage(returnTo: string, permission?: PermissionKey): Promise<StaffContext> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  const staff = await getStaffContext();
  if (!staff) notFound();
  if (permission && !staff.permissions.has(permission)) notFound();
  return staff;
}
