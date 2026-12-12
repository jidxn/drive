import { sql } from "drizzle-orm";
import { connection } from "next/server";

import { serverEnv } from "@/shared/config/env";
import { db } from "@/shared/db";
import { BUCKETS, checkBucket } from "@/shared/lib/storage";

type Check = { status: "ok" | "error"; ms: number };

/**
 * GET /api/health: shows which build is live and whether each Neon service responds.
 * Returns 503 when any dependency is down, so uptime monitors can alert on it.
 */
export async function GET() {
  // With Cache Components a GET handler with no request-time API is prerendered
  // at build time. Health must be checked per request.
  await connection();

  const env = serverEnv();
  const [database, auth, storage] = await Promise.all([
    timed("database", () => db.execute(sql`select 1`)),
    timed("auth", async () => {
      const res = await fetch(`${env.NEON_AUTH_BASE_URL.replace(/\/$/, "")}/ok`, {
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`auth /ok returned ${res.status}`);
    }),
    timed("storage", () => checkBucket(BUCKETS.uploads)),
  ]);
  const ok = [database, auth, storage].every((c) => c.status === "ok");

  return Response.json(
    {
      ok,
      env: env.NODE_ENV,
      commit: env.COMMIT_SHA?.slice(0, 7) ?? "local",
      checks: { database, auth, storage },
      time: new Date().toISOString(),
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

async function timed(name: string, fn: () => Promise<unknown>): Promise<Check> {
  const started = performance.now();
  try {
    await fn();
    return { status: "ok", ms: Math.round(performance.now() - started) };
  } catch (err) {
    // Log the real error server-side only; never echo connection details to the client.
    console.error(`[api/health] ${name} check failed:`, err);
    return { status: "error", ms: Math.round(performance.now() - started) };
  }
}
