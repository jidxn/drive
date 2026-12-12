/**
 * Only allow same-site relative redirect targets. Blocks open redirects such as
 * `https://evil.com`, `//evil.com`, `/\evil.com` and `/a/..//evil.com`-style tricks
 * by resolving against a dummy origin and checking it didn't change.
 */
export function safeRedirect(raw: string | null | undefined, fallback = "/account"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  try {
    const base = "https://maxdrive.invalid";
    const url = new URL(raw, base);
    if (url.origin !== base) return fallback;
    const path = url.pathname + url.search + url.hash;
    return path.startsWith("//") ? fallback : path;
  } catch {
    return fallback;
  }
}
