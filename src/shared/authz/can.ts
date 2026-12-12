import "server-only";

import type { PermissionKey } from "./permissions";
import { getCurrentUser, getStaffContext, type CurrentUser, type StaffContext } from "./session";

/**
 * Server-action / route-handler guards. Server actions are public HTTP
 * endpoints: a layout guard does NOT protect them. Every mutating action
 * calls one of these first and bails out on `ok: false`:
 *
 *   const auth = await requireCan("users.invite");
 *   if (!auth.ok) return { success: false, error: auth.error };
 *
 * Hidden buttons are only a convenience; this is the security boundary.
 * Staff guards check the session with Neon directly (no cookie cache), so a
 * revoked session can't make staff changes.
 */
export type UserAuthResult = { ok: true; user: CurrentUser } | { ok: false; error: string };
export type StaffAuthResult = { ok: true; staff: StaffContext } | { ok: false; error: string };

export async function requireUser(): Promise<UserAuthResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "You must be signed in." };
  return { ok: true, user };
}

export async function requireStaff(): Promise<StaffAuthResult> {
  const user = await getCurrentUser(true);
  if (!user) return { ok: false, error: "You must be signed in." };
  const staff = await getStaffContext(true);
  if (!staff) return { ok: false, error: "This is only available to MAXDRIVE staff." };
  return { ok: true, staff };
}

export async function requireCan(permission: PermissionKey): Promise<StaffAuthResult> {
  const result = await requireStaff();
  if (!result.ok) return result;
  if (!result.staff.permissions.has(permission)) return { ok: false, error: "You don't have permission to do that." };
  return result;
}

/** Non-throwing check for UI decisions (show/hide) in server components. Not a security check. */
export async function can(permission: PermissionKey): Promise<boolean> {
  const staff = await getStaffContext();
  return !!staff?.permissions.has(permission);
}
