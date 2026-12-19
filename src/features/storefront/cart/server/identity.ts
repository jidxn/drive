import "server-only";

import { cookies } from "next/headers";

import { getCurrentUser } from "@/shared/authz/session";
import { serverEnv } from "@/shared/config/env";

import { mergeGuestCartIntoUser } from "./merge";

export const GUEST_CART_COOKIE = "md_guest";
const GUEST_MAX_AGE = 60 * 60 * 24 * 90; // 90 days

export type CartIdentity = { kind: "user"; userId: string } | { kind: "guest"; guestId: string } | { kind: "none" };

/**
 * Read-only: safe in Server Components (never mutates cookies).
 * If a signed-in user still has a guest cart in DB, merges it transparently in DB.
 */
export async function getCartIdentity(): Promise<CartIdentity> {
  const user = await getCurrentUser();
  const guestId = (await cookies()).get(GUEST_CART_COOKIE)?.value;
  if (user) {
    if (guestId) {
      await mergeGuestCartIntoUser(guestId, user.id);
    }
    return { kind: "user", userId: user.id };
  }
  return guestId ? { kind: "guest", guestId } : { kind: "none" };
}

/** Mutating: only from Server Actions / Route Handlers. Mints or clears guest cookie as needed. */
export async function getOrCreateCartIdentity(): Promise<Exclude<CartIdentity, { kind: "none" }>> {
  const user = await getCurrentUser();
  const store = await cookies();
  const existingGuestId = store.get(GUEST_CART_COOKIE)?.value;

  if (user) {
    if (existingGuestId) {
      await mergeGuestCartIntoUser(existingGuestId, user.id);
      store.delete(GUEST_CART_COOKIE);
    }
    return { kind: "user", userId: user.id };
  }

  let guestId = existingGuestId;
  if (!guestId) {
    guestId = crypto.randomUUID();
    store.set(GUEST_CART_COOKIE, guestId, {
      maxAge: GUEST_MAX_AGE,
      httpOnly: true,
      sameSite: "lax",
      secure: serverEnv().NODE_ENV === "production",
      path: "/",
    });
  }
  return { kind: "guest", guestId };
}
