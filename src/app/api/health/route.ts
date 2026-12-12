import { connection } from "next/server";

import { serverEnv } from "@/shared/config/env";

/**
 * GET /api/health: shows which build is live and whether its dependencies respond.
 * Later steps add checks here (database in Step 3).
 */
export async function GET() {
  // With Cache Components a GET handler with no request-time API is prerendered
  // at build time. Health must be checked per request.
  await connection();

  const { COMMIT_SHA, NODE_ENV } = serverEnv();
  return Response.json(
    {
      ok: true,
      env: NODE_ENV,
      commit: COMMIT_SHA?.slice(0, 7) ?? "local",
      time: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
