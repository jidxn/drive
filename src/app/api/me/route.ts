import { getSession } from "@/shared/lib/auth/server";

/**
 * GET /api/me: the signed-in user, or 401. Verifies the session on the server
 * (not just that a cookie exists). Used by the smoke test; Step 4 builds on it.
 */
export async function GET() {
  const { data: session } = await getSession();
  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const { id, email, name, emailVerified } = session.user;
  return Response.json({ user: { id, email, name, emailVerified } }, { headers: { "Cache-Control": "no-store" } });
}
