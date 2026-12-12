import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

import { withVerifiedSsl } from "./src/shared/db/url";

// Load .env.local / .env exactly the way Next.js does, so drizzle-kit and the app
// always talk to the same Neon branch.
loadEnvConfig(process.cwd());

// Migrations must use the DIRECT (unpooled) connection: PgBouncer's transaction
// mode breaks migration tools (e.g. `prepared statement "s0" already exists`).
const url = process.env.DATABASE_URL_UNPOOLED;

// `db:generate` only diffs the schema and needs no database; migrate/studio do.
const needsDb = !process.argv.includes("generate");
if (needsDb && !url) {
  throw new Error("DATABASE_URL_UNPOOLED is not set. Run `neon env pull` (see .env.example).");
}

export default defineConfig({
  schema: "./src/shared/db/schema/index.ts",
  out: "./src/shared/db/migrations",
  dialect: "postgresql",
  dbCredentials: { url: url ? withVerifiedSsl(url) : "" },
  // Only manage our own schema. Neon Auth owns the `neon_auth` schema in the same database.
  schemaFilter: ["public"],
  // Record applied migrations in drizzle.__drizzle_migrations.
  migrations: { schema: "drizzle" },
  strict: true,
  verbose: true,
});
