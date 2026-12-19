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
  NEXT_PUBLIC_ALLOW_INDEXING: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  NEXT_PUBLIC_SENTRY_DSN: z.string().optional(),
  NEXT_PUBLIC_POSTHOG_KEY: z.string().optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z.string().optional(),
});

const postgresUrl = z.url({ protocol: /^postgres(ql)?$/, error: "must be a postgresql:// connection string" });

/**
 * Server variables. Everything except NEON_AUTH_COOKIE_SECRET is written by
 * `neon env pull` / `neon deploy` from the linked Neon branch.
 */
const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  /** Git SHA of the deployed commit (Vercel or Netlify), shown by /api/health. */
  COMMIT_SHA: z.string().optional(),

  // Postgres
  /** Pooled (PgBouncer) URL, used by the app at runtime. */
  DATABASE_URL: postgresUrl,
  /** Direct URL, used by drizzle-kit for migrations. Not needed at runtime. */
  DATABASE_URL_UNPOOLED: postgresUrl.optional(),

  // Neon Auth (managed Better Auth)
  NEON_AUTH_BASE_URL: z.url({ protocol: /^https$/ }),
  /** Signs the session-data cookie. Not created by Neon: generate with `openssl rand -base64 32`. */
  NEON_AUTH_COOKIE_SECRET: z.string().min(32, "must be at least 32 characters (openssl rand -base64 32)"),

  // Object storage (S3-compatible). Standard AWS names, so the AWS SDK reads them too.
  AWS_ENDPOINT_URL_S3: z.url({ protocol: /^https$/ }),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  AWS_REGION: z.string().min(1),

  // Optional AI product description generation
  OPENROUTER_API_KEY: z.string().optional(),

  // Paystack (online checkout & webhook verification)
  PAYSTACK_SECRET_KEY: z.string().optional(),

  // Bearer secret for scheduled cron endpoints (e.g. /api/cron/expire-orders)
  CRON_SECRET: z.string().optional(),

  // Notifications: Resend (email) & Meta WhatsApp Cloud API
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: z.string().optional(),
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

export const clientEnv = parse(
  clientSchema,
  {
    NEXT_PUBLIC_APP_URL: resolveAppUrl(),
    NEXT_PUBLIC_ALLOW_INDEXING: process.env.NEXT_PUBLIC_ALLOW_INDEXING || undefined,
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN || undefined,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY || undefined,
    NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST || undefined,
  },
  "public",
);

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
      DATABASE_URL: process.env.DATABASE_URL,
      DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED || undefined,
      NEON_AUTH_BASE_URL: process.env.NEON_AUTH_BASE_URL,
      NEON_AUTH_COOKIE_SECRET: process.env.NEON_AUTH_COOKIE_SECRET,
      AWS_ENDPOINT_URL_S3: process.env.AWS_ENDPOINT_URL_S3,
      AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
      AWS_REGION: process.env.AWS_REGION,
      OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || undefined,
      PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY || undefined,
      CRON_SECRET: process.env.CRON_SECRET || undefined,
      RESEND_API_KEY: process.env.RESEND_API_KEY || undefined,
      RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL || undefined,
      WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN || undefined,
      WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID || undefined,
      WHATSAPP_WEBHOOK_VERIFY_TOKEN: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || undefined,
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
