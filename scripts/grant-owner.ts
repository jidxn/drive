/**
 * Make the first Owner on a fresh install.
 *
 *   1. Sign up on the site with the owner's email (this creates their app_user row
 *      the first time they open a page while signed in).
 *   2. npm run db:grant-owner -- owner@example.com
 *
 * After that, the Owner invites everyone else from Admin → Team.
 * Safe to re-run; it's recorded in audit_log.
 */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !email.includes("@")) {
    console.error("Usage: npm run db:grant-owner -- <email>");
    process.exit(1);
  }

  const { eq, sql } = await import("drizzle-orm");
  const { db, pool } = await import("@/shared/db");
  const { appUser, auditLog, role, staffMember } = await import("@/shared/db/schema");

  try {
    const user = await db.query.appUser.findFirst({ where: sql`lower(${appUser.email}) = ${email}` });
    if (!user) {
      console.error(`No user with email ${email}. Sign up on the site and open any page while signed in, then re-run.`);
      process.exitCode = 1;
      return;
    }
    const owner = await db.query.role.findFirst({ where: eq(role.name, "Owner") });
    if (!owner) {
      console.error("The Owner role is missing. Run `npm run db:seed` first.");
      process.exitCode = 1;
      return;
    }

    await db.transaction(async (tx) => {
      await tx
        .insert(staffMember)
        .values({ userId: user.id, roleId: owner.id, jobTitle: "Owner" })
        .onConflictDoUpdate({ target: staffMember.userId, set: { roleId: owner.id } });
      await tx.insert(auditLog).values({
        actorUserId: null,
        actorEmail: "cli:db:grant-owner",
        action: "staff.grant_owner",
        entityType: "app_user",
        entityId: user.id,
        metadata: { email },
      });
    });
    console.log(`${email} is now an Owner.`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
