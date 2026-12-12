import "server-only";

import { createNeonAuth } from "@neon/auth/next/server";
import { createAuthServer, extractNeonAuthCookies, type RequestContext } from "@neon/auth/server";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";

import { serverEnv } from "@/shared/config/env";

/**
 * Neon Auth (managed Better Auth). Neon hosts the auth server and stores users
 * in the `neon_auth` schema of our database. Do NOT call `betterAuth()`, add a
 * DB adapter or run Better Auth migrations.
 *
 * - `auth.handler()`: same-origin proxy for the browser client (app/api/auth/[...path]).
 * - `auth.middleware()`: OAuth callback handling in src/proxy.ts.
 * - `auth.updateUser()` etc.: in server actions and route handlers.
 * - `getSession()` below: read the session anywhere, including server components.
 *
 * Every mutating server action must still check the session itself
 * (requireUser / requireCan in shared/authz).
 *
 * Session cache: the SDK keeps a signed copy of the session in a cookie and
 * trusts it until it expires, without asking Neon. So a session revoked from
 * another device (sign out other devices, password change) keeps working until
 * then. Default is 300s; we use 60s to shorten that window at the cost of one
 * upstream check per user per minute. For high-risk actions (staff, Step 5+)
 * pass `{ query: { disableCookieCache: "true" } }` to getSession's server.
 */
const env = serverEnv();
const SESSION_DATA_TTL = 60;

export const auth = createNeonAuth({
  baseUrl: env.NEON_AUTH_BASE_URL,
  cookies: { secret: env.NEON_AUTH_COOKIE_SECRET, sessionDataTtl: SESSION_DATA_TTL },
});

/**
 * Same request context as the SDK's Next.js adapter, except cookie writes may
 * fail softly. When Neon answers a session read with Set-Cookie (clearing an
 * invalid session, or a routine session refresh), the stock adapter calls
 * `cookies().set()`, which Next.js forbids while rendering a page: the whole
 * page crashed ("Cookies can only be modified in a Server Action or Route
 * Handler"). Here a write is skipped during render; the session data is still
 * returned, and the next request through /api/auth (or an action) writes the
 * cookies for real. In actions and route handlers writes work as before.
 */
async function renderSafeContext(): Promise<RequestContext> {
  const cookieStore = await cookies();
  const headerStore = await headers();
  return {
    getCookies: () => extractNeonAuthCookies(headerStore),
    setCookie(name, value, options) {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // Rendering a server component: cookies are read-only here. Skip.
      }
    },
    getHeader: (name) => headerStore.get(name) ?? null,
    getOrigin: () => headerStore.get("origin") || headerStore.get("referer")?.split("/").slice(0, 3).join("/") || "",
    getFramework: () => "nextjs",
  };
}

const sessionServer = createAuthServer({
  baseUrl: env.NEON_AUTH_BASE_URL,
  cookieSecret: env.NEON_AUTH_COOKIE_SECRET,
  sessionDataTtl: SESSION_DATA_TTL,
  context: renderSafeContext,
});

/**
 * Read the current session. Use this instead of `auth.getSession()`, which
 * crashes server components when Neon refreshes or clears cookies (see above).
 * `connection()` first marks the caller as request-time, so Cache Components
 * doesn't try (and fail) to prerender it at build time.
 */
export async function getSession({ fresh = false }: { fresh?: boolean } = {}) {
  await connection();
  // fresh: ask Neon instead of trusting the signed session cookie (up to
  // SESSION_DATA_TTL old), so a just-revoked session is refused. Used by staff
  // guards in server actions; costs one upstream call.
  return fresh ? sessionServer.getSession({ query: { disableCookieCache: "true" } }) : sessionServer.getSession();
}
