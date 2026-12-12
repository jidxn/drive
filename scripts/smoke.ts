/**
 * End-to-end smoke test for the Neon services, using the app's own modules.
 *
 *   npm run smoke                 # database + storage, against .env.local
 *   npm run smoke -- --app http://localhost:3000   # also auth, through the running app
 *
 * Runs with `--conditions=react-server` so `import "server-only"` resolves.
 * Everything it creates is deleted again. Exits non-zero on the first failure.
 */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const appArg = process.argv.indexOf("--app");
const appUrl = appArg > -1 ? process.argv[appArg + 1]?.replace(/\/$/, "") : undefined;

let failures = 0;
async function step(name: string, fn: () => Promise<string | void>) {
  try {
    const note = await fn();
    console.log(`  ✓ ${name}${note ? `  (${note})` : ""}`);
  } catch (err) {
    failures++;
    console.log(`  ✗ ${name}: ${err instanceof Error ? err.message : String(err)}`);
  }
}
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

async function main() {
  const { eq, sql } = await import("drizzle-orm");
  const { db } = await import("@/shared/db");
  const { appUser } = await import("@/shared/db/schema");
  const storage = await import("@/shared/lib/storage");

  const tag = `smoke-${Date.now()}`;

  console.log("Postgres (drizzle + pg, pooled URL)");
  await step("insert, read and delete an app_user row", async () => {
    const [row] = await db
      .insert(appUser)
      .values({ authUid: tag, email: `${tag}@example.test` })
      .returning();
    assert(row?.id, "insert returned no row");
    const found = await db.query.appUser.findFirst({ where: eq(appUser.authUid, tag) });
    assert(found?.id === row.id, "row not found after insert");
    await db.delete(appUser).where(eq(appUser.id, row.id));
    const gone = await db.query.appUser.findFirst({ where: eq(appUser.authUid, tag) });
    assert(!gone, "row still present after delete");
    return `id ${row.id.slice(0, 8)}…`;
  });
  await step("transaction rolls back on error", async () => {
    await db
      .transaction(async (tx) => {
        await tx.insert(appUser).values({ authUid: `${tag}-tx` });
        throw new Error("rollback");
      })
      .catch((e: Error) => assert(e.message === "rollback", e.message));
    const found = await db.query.appUser.findFirst({ where: eq(appUser.authUid, `${tag}-tx`) });
    assert(!found, "row survived a rolled-back transaction");
  });

  console.log("Staff roles (db:seed)");
  await step("roles and permissions match the matrix", async () => {
    const { ROLE_NAMES, ROLE_PERMISSIONS, PERMISSION_KEYS } = await import("@/shared/authz/permissions");
    const rows = await db.query.role.findMany({
      with: { rolePermissions: { with: { permission: { columns: { key: true } } } } },
    });
    assert(
      rows.length === ROLE_NAMES.length,
      `expected ${ROLE_NAMES.length} roles, found ${rows.length}. Run npm run db:seed`,
    );
    for (const r of rows) {
      const got = r.rolePermissions
        .map((rp) => rp.permission.key)
        .sort()
        .join(",");
      const want = [...ROLE_PERMISSIONS[r.name]].sort().join(",");
      assert(got === want, `${r.name} permissions differ from the matrix. Run npm run db:seed`);
    }
    return `${rows.length} roles, ${PERMISSION_KEYS.length} permissions`;
  });

  if (appUrl) {
    await step("/admin redirects to sign-in when signed out", async () => {
      const res = await fetch(`${appUrl}/admin`, { redirect: "manual" });
      assert(res.status === 307 && res.headers.get("location")?.startsWith("/sign-in"), `got ${res.status}`);
    });
  }

  console.log("Object storage (S3 client, bucket 'uploads')");
  const key = `smoke/${tag}.txt`;
  const body = `MAXDRIVE smoke test ${tag}`;
  await step("bucket reachable", () => storage.checkBucket(storage.BUCKETS.uploads));
  await step("put object", () => storage.putObject("uploads", key, body, { contentType: "text/plain" }));
  await step("presigned GET returns the same bytes", async () => {
    const url = await storage.presignGet("uploads", key, 60);
    const res = await fetch(url);
    assert(res.ok, `GET ${res.status}`);
    assert((await res.text()) === body, "body mismatch");
  });
  await step("unsigned GET is refused (bucket is private)", async () => {
    const res = await fetch(`${process.env.AWS_ENDPOINT_URL_S3}/uploads/${key}`);
    assert(res.status === 403 || res.status === 401, `expected 401/403, got ${res.status}`);
    return `HTTP ${res.status}`;
  });
  await step("presigned PUT from a 'browser'", async () => {
    const putKey = `smoke/${tag}-browser.txt`;
    const url = await storage.presignPut("uploads", putKey, "text/plain", 60);
    const res = await fetch(url, { method: "PUT", body: "from browser", headers: { "Content-Type": "text/plain" } });
    assert(res.ok, `PUT ${res.status}`);
    await storage.deleteObject("uploads", putKey);
  });
  await step("delete object, then GET is 404", async () => {
    await storage.deleteObject("uploads", key);
    const res = await fetch(await storage.presignGet("uploads", key, 60));
    assert(res.status === 404, `expected 404, got ${res.status}`);
  });

  if (appUrl) {
    console.log(`Neon Auth (through the app at ${appUrl})`);
    const email = `${tag}@example.test`;
    const password = `Pw-${crypto.randomUUID()}`;
    let cookie = "";
    const keepCookies = (res: Response) => {
      const set = res.headers.getSetCookie();
      if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
    };
    const post = (path: string, json: unknown) =>
      fetch(`${appUrl}/api/auth${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: appUrl, ...(cookie ? { Cookie: cookie } : {}) },
        body: JSON.stringify(json),
        redirect: "manual",
      });
    const me = () => fetch(`${appUrl}/api/me`, { headers: cookie ? { Cookie: cookie } : {} });

    await step("/api/me is 401 when signed out", async () => {
      const res = await fetch(`${appUrl}/api/me`);
      assert(res.status === 401, `got ${res.status}`);
    });
    await step("sign up with email + password", async () => {
      const res = await post("/sign-up/email", { email, password, name: "Smoke Test" });
      assert(res.ok, `HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      keepCookies(res);
      assert(cookie, "no session cookie set");
    });
    await step("/api/me returns the new user (server-side session)", async () => {
      const res = await me();
      assert(res.ok, `HTTP ${res.status}`);
      const data = (await res.json()) as { user?: { email?: string } };
      assert(data.user?.email === email, "wrong user");
    });
    await step("sign out, then /api/me is 401", async () => {
      const res = await post("/sign-out", {});
      assert(res.ok, `HTTP ${res.status}`);
      keepCookies(res);
      const after = await me();
      assert(after.status === 401, `got ${after.status}`);
    });
    await step("wrong password is rejected", async () => {
      const res = await post("/sign-in/email", { email, password: "wrong-password-123" });
      assert(res.status === 401 || res.status === 400 || res.status === 403, `got ${res.status}`);
      return `HTTP ${res.status}`;
    });
    await step("sign in again, then /api/me works", async () => {
      cookie = "";
      const res = await post("/sign-in/email", { email, password });
      assert(res.ok, `HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      keepCookies(res);
      const after = await me();
      assert(after.ok, `me HTTP ${after.status}`);
    });
    await step("user is stored in neon_auth (same database)", async () => {
      const rows = await db.execute(sql`select id from neon_auth."user" where email = ${email}`);
      assert(rows.rows.length === 1, `expected 1 row, got ${rows.rows.length}`);
    });
    // Managed Neon Auth disables the self-service /delete-user endpoint (404), so
    // remove the test user directly. Sessions and accounts cascade. Only ever
    // touches this run's smoke-*@example.test address.
    await step("clean up the test user", async () => {
      const res = await db.execute(sql`delete from neon_auth."user" where email = ${email}`);
      assert(res.rowCount === 1, `deleted ${res.rowCount} rows`);
    });
  }

  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
