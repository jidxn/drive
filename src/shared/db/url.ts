/**
 * Neon URLs come with `sslmode=require`. node-postgres currently treats that as
 * `verify-full` (full certificate check) but warns that pg v9 will weaken it to
 * libpq semantics (encrypt without verifying). Ask for `verify-full` explicitly:
 * same secure behaviour today, no warning, and no silent downgrade on upgrade.
 * Neon serves publicly trusted certificates, so verification works out of the box.
 */
export function withVerifiedSsl(connectionString: string): string {
  const url = new URL(connectionString);
  const mode = url.searchParams.get("sslmode");
  if (!mode || mode === "require" || mode === "prefer" || mode === "verify-ca") {
    url.searchParams.set("sslmode", "verify-full");
  }
  return url.toString();
}
