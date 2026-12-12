import "server-only";

import { getCurrentUser, type CurrentUser } from "./session";

/**
 * Server-action / route-handler guards. Server actions are public HTTP
 * endpoints: a layout guard does NOT protect them. Every mutating action
 * calls one of these first and bails out on `ok: false`:
 *
 *   const auth = await requireUser();
 *   if (!auth.ok) return { success: false, error: auth.error };
 *
 * Hidden buttons are only a convenience; this is the security boundary.
 * requireStaff / requireCan(permission) arrive in Step 5.
 */
export type UserAuthResult = { ok: true; user: CurrentUser } | { ok: false; error: string };

export async function requireUser(): Promise<UserAuthResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "You must be signed in." };
  return { ok: true, user };
}
