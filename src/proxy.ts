import { NextResponse, type NextRequest } from "next/server";

import { auth } from "@/shared/lib/auth/server";

/**
 * Next.js 16 Proxy (formerly middleware). Two jobs, nothing else:
 *
 * 1. `/auth/callback`: hand over to the Neon Auth middleware. After Google
 *    sign-in, Neon redirects here with a one-time `neon_auth_session_verifier`
 *    that must be exchanged for the session cookie. The callback page then
 *    forwards to `?next=`.
 *
 * 2. `/account/*`, `/admin/*`: optimistic redirect to /sign-in?next=… when
 *    there is no session cookie at all. It only checks that the cookie EXISTS.
 *    Real verification happens server-side in every page, action and route
 *    (`getCurrentUser`, `requireUser`). Proxy is never the security boundary.
 */
const neonAuthMiddleware = auth.middleware({ loginUrl: "/sign-in" });

// Neon Auth's session cookie (the SDK's NEON_AUTH_SESSION_COOKIE_NAME).
const SESSION_COOKIE = "__Secure-neon-auth.session_token";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/auth/callback") return neonAuthMiddleware(request);

  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/sign-in";
  url.search = `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/account/:path*", "/admin/:path*", "/auth/callback"],
};
