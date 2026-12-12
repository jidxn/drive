import { z } from "zod";

/**
 * The single place that reads environment variables.
 *
 * - `clientEnv`: NEXT_PUBLIC_* values. Safe in the browser. Each one must be
 *   read as a literal `process.env.NEXT_PUBLIC_X` below so Next.js inlines it.
 * - `serverEnv()`: secrets and server-only settings. Throws if called in the browser.
 *
 * next.config.ts calls `validateEnv()`, so a missing or malformed variable
 * fails `next build` with a readable message instead of crashing at runtime.
 * Add every new variable here AND to .env.example.
 */

function trimSlash(url: string) {
  return url.replace(/\/+$/, "");
}

/** Vercel preview URLs change per deploy, so fall back to the one Vercel exposes. */
function resolveAppUrl(): string | undefined {
  const explicit = process.env.NEXT_PUBLIC_APP_URL;
  if (explicit) return explicit;
  const vercel = process.env.NEXT_PUBLIC_VERCEL_URL;
  return vercel ? `https://${vercel}` : undefined;
}

const clientSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.url({ protocol: /^https?$/ }).transform(trimSlash),
});

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  /** Git SHA of the deployed commit (Vercel or Netlify), shown by /api/health. */
  COMMIT_SHA: z.string().optional(),
});

function format(error: z.ZodError) {
  return error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
}

function parse<T extends z.ZodType>(schema: T, input: unknown, label: string): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new Error(`Invalid ${label} environment variables:\n${format(result.error)}\nSee .env.example.`);
  }
  return result.data;
}

export const clientEnv = parse(clientSchema, { NEXT_PUBLIC_APP_URL: resolveAppUrl() }, "public");

export type ServerEnv = z.output<typeof serverSchema>;
let cachedServerEnv: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("serverEnv() was called in the browser. Server values must stay on the server.");
  }
  cachedServerEnv ??= parse(
    serverSchema,
    {
      NODE_ENV: process.env.NODE_ENV,
      COMMIT_SHA: process.env.VERCEL_GIT_COMMIT_SHA || process.env.COMMIT_REF || undefined,
    },
    "server",
  );
  return cachedServerEnv;
}

/** Called from next.config.ts so bad config fails the build. */
export function validateEnv() {
  serverEnv();
  return clientEnv;
}
