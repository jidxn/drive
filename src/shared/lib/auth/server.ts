import "server-only";

import { createNeonAuth } from "@neon/auth/next/server";
import { connection } from "next/server";

import { serverEnv } from "@/shared/config/env";

/**
 * Neon Auth (managed Better Auth). Neon hosts the auth server and stores users
 * in the `neon_auth` schema of our database. Do NOT call `betterAuth()`, add a
 * DB adapter or run Better Auth migrations.
 *
 * - `auth.handler()`: same-origin proxy for the browser client (app/api/auth/[...path]).
 * - `getSession()` below: read the session in server components, route handlers and actions.
 * - `auth.middleware()`: optional optimistic redirect for src/proxy.ts (Step 4).
 *
 * Every mutating server action must still check the session itself
 * (requireUser / requireCan in shared/authz).
 *
 * Session cache: the SDK keeps a signed copy of the session in a cookie and
 * trusts it until it expires, without asking Neon. So a session revoked from
 * another device (sign out other devices, password change) keeps working until
 * then. Default is 300s; we use 60s to shorten that window at the cost of one
 * upstream check per user per minute. For high-risk actions (staff, Step 5+)
 * pass `{ query: { disableCookieCache: "true" } }` to auth.getSession().
 */
const env = serverEnv();

export const auth = createNeonAuth({
  baseUrl: env.NEON_AUTH_BASE_URL,
  cookies: { secret: env.NEON_AUTH_COOKIE_SECRET, sessionDataTtl: 60 },
});

/**
 * Use this instead of `auth.getSession()` directly. With Cache Components, Next
 * tries to prerender at build time and rejects `cookies()`; the SDK catches that
 * and logs a scary "Cookie validation error". `connection()` first tells Next
 * this needs a real request, so prerendering stops cleanly. (Cache Components
 * also rejects the SDK docs' `export const dynamic = "force-dynamic"`.)
 */
export async function getSession() {
  await connection();
  return auth.getSession();
}
