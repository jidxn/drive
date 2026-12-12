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
 * Every mutating server action must still check the session itself (Step 4 adds
 * requireUser / requireCan in shared/authz).
 */
const env = serverEnv();

export const auth = createNeonAuth({
  baseUrl: env.NEON_AUTH_BASE_URL,
  cookies: { secret: env.NEON_AUTH_COOKIE_SECRET },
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
