import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { serverEnv } from "@/shared/config/env";

import * as schema from "./schema";
import { withVerifiedSsl } from "./url";

/**
 * Database client.
 *
 * - Driver: `node-postgres` (`pg`) over Neon's **pooled** URL. This is Neon's
 *   recommendation for Next.js on Vercel (Fluid compute keeps instances warm,
 *   so a TCP pool is reused across requests). It supports interactive
 *   transactions, which checkout, stock and purchases rely on.
 * - One pool per server instance, reused across requests and dev hot reloads.
 * - `attachDatabasePool` lets Vercel close idle clients before it suspends an
 *   instance, so connections don't leak. It does nothing outside Vercel.
 * - Migrations don't use this client: drizzle-kit uses DATABASE_URL_UNPOOLED.
 */
const globalForDb = globalThis as unknown as { __maxdrivePool?: Pool };

function createPool() {
  const pool = new Pool({
    connectionString: withVerifiedSsl(serverEnv().DATABASE_URL),
    max: 10,
    idleTimeoutMillis: 5_000,
  });
  // Without a listener, an error on an idle client (e.g. Neon scaling to zero) crashes the process.
  pool.on("error", (err) => console.error("[db] idle client error:", err.message));
  attachDatabasePool(pool);
  return pool;
}

/** Exported for scripts that must close it when done (`await pool.end()`). */
export const pool = (globalForDb.__maxdrivePool ??= createPool());

export const db = drizzle({ client: pool, schema });

export type Db = typeof db;
/** Either the root db or a transaction handle, for helpers usable in both. */
export type DbOrTx = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];
