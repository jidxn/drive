/**
 * Sync roles and permissions into the database from shared/authz/permissions.ts.
 *
 *   npm run db:seed
 *
 * Safe to run any number of times: roles and permissions are upserted by their
 * unique name/key, and each role's grants are replaced with exactly what the
 * matrix says (inside one transaction, so a role never has partial grants).
 * Staff memberships are never touched.
 */
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { eq, inArray, notInArray } = await import("drizzle-orm");
  const { db, pool } = await import("@/shared/db");
  const { permission, role, rolePermission, storeSettings, STORE_SETTINGS_ID } = await import("@/shared/db/schema");
  const { PERMISSION_DESCRIPTIONS, PERMISSION_KEYS, ROLE_DESCRIPTIONS, ROLE_NAMES, ROLE_PERMISSIONS } =
    await import("@/shared/authz/permissions");

  await db.transaction(async (tx) => {
    const permissionIds = new Map<string, string>();
    for (const key of PERMISSION_KEYS) {
      const [row] = await tx
        .insert(permission)
        .values({ key, description: PERMISSION_DESCRIPTIONS[key] })
        .onConflictDoUpdate({ target: permission.key, set: { description: PERMISSION_DESCRIPTIONS[key] } })
        .returning({ id: permission.id });
      permissionIds.set(key, row.id);
    }

    // Permissions removed from the matrix lose their grants (rows cascade).
    const stale = await tx
      .delete(permission)
      .where(notInArray(permission.key, [...PERMISSION_KEYS]))
      .returning({ key: permission.key });
    if (stale.length) console.log(`  removed permissions: ${stale.map((s) => s.key).join(", ")}`);

    for (const name of ROLE_NAMES) {
      const [row] = await tx
        .insert(role)
        .values({ name, description: ROLE_DESCRIPTIONS[name] })
        .onConflictDoUpdate({ target: role.name, set: { description: ROLE_DESCRIPTIONS[name] } })
        .returning({ id: role.id });

      await tx.delete(rolePermission).where(eq(rolePermission.roleId, row.id));
      const grants = ROLE_PERMISSIONS[name].map((key) => ({ roleId: row.id, permissionId: permissionIds.get(key)! }));
      if (grants.length) await tx.insert(rolePermission).values(grants);
      console.log(`  ${name.padEnd(10)} ${grants.length} permissions`);
    }

    const counts = await tx
      .select({ id: role.id })
      .from(role)
      .where(inArray(role.name, [...ROLE_NAMES]));
    console.log(`Roles: ${counts.length}, permissions: ${PERMISSION_KEYS.length}`);
  });

  // Starter details for a fresh install; staff edit them in Admin → Store settings.
  const created = await db
    .insert(storeSettings)
    .values({
      id: STORE_SETTINGS_ID,
      name: "MAXDRIVE",
      legalName: "Maxdrive Autoparts & Service",
      tagline: "Parts that fit. Service you trust.",
      city: "Accra",
      country: "GH",
      currency: "GHS",
      deliveryFeeMinor: 5000,
      freeDeliveryThresholdMinor: 80000,
    })
    .onConflictDoNothing()
    .returning({ id: storeSettings.id });
  console.log(created.length ? "Store settings: created with defaults" : "Store settings: kept");

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
