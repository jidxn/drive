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
  const {
    category,
    permission,
    role,
    rolePermission,
    service,
    storeSettings,
    STORE_SETTINGS_ID,
    vehicleMake,
    vehicleModel,
  } = await import("@/shared/db/schema");
  const { PERMISSION_DESCRIPTIONS, PERMISSION_KEYS, ROLE_DESCRIPTIONS, ROLE_NAMES, ROLE_PERMISSIONS } =
    await import("@/shared/authz/permissions");
  const { slugify } = await import("@/shared/lib/slug");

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

  // Starter categories and vehicle makes/models; idempotent (never overwrites staff edits).
  const CATEGORIES: Array<{ name: string; icon: string }> = [
    { name: "Brakes", icon: "disc" },
    { name: "Oils & Fluids", icon: "droplet" },
    { name: "Filters", icon: "filter" },
    { name: "Batteries & Electrical", icon: "battery" },
    { name: "Ignition", icon: "zap" },
    { name: "Suspension & Steering", icon: "gauge" },
    { name: "Engine Parts", icon: "cog" },
    { name: "Cooling", icon: "thermometer" },
    { name: "Lighting", icon: "lightbulb" },
    { name: "Tyres & Wheels", icon: "circle-dot" },
    { name: "Body parts", icon: "car" },
    { name: "Accessories", icon: "component" },
  ];

  let addedCategories = 0;
  for (const [i, c] of CATEGORIES.entries()) {
    const inserted = await db
      .insert(category)
      .values({ name: c.name, slug: slugify(c.name), icon: c.icon, sortOrder: i })
      .onConflictDoNothing()
      .returning({ id: category.id });
    addedCategories += inserted.length;
  }
  console.log(`Categories: ${addedCategories} added`);

  const VEHICLES: Record<string, string[]> = {
    Toyota: ["Corolla", "Camry", "RAV4", "Yaris", "Hilux", "Land Cruiser", "Highlander", "Vitz"],
    Honda: ["Civic", "Accord", "CR-V", "Fit", "Pilot"],
    Subaru: ["Legacy", "Outback", "Crosstrek", "Forester", "Impreza"],
    Hyundai: ["Elantra", "Sonata", "Tucson", "Santa Fe", "Accent"],
    Kia: ["Rio", "Picanto", "Sportage", "Sorento", "Cerato"],
    Nissan: ["Almera", "Sentra", "X-Trail", "Pathfinder", "Navara"],
    Benz: ["C-Class", "E-Class", "GLE", "ML"],
    BMW: ["3 Series", "5 Series", "X3", "X5"],
    Ford: ["Focus", "Ranger", "Explorer", "Escape"],
    Volkswagen: ["Golf", "Passat", "Tiguan", "Polo"],
    Mitsubishi: ["L200", "Pajero", "Outlander"],
    Mazda: ["Mazda3", "Mazda6", "CX-5"],
    Lexus: ["RX", "ES", "GX"],
  };

  let addedMakes = 0;
  let addedModels = 0;
  for (const [makeName, models] of Object.entries(VEHICLES)) {
    const existing = await db.query.vehicleMake.findFirst({
      where: eq(vehicleMake.name, makeName),
      columns: { id: true },
    });
    let makeId = existing?.id;
    if (!makeId) {
      const [inserted] = await db
        .insert(vehicleMake)
        .values({ name: makeName, slug: slugify(makeName) })
        .returning({ id: vehicleMake.id });
      makeId = inserted.id;
      addedMakes++;
    }
    for (const modelName of models) {
      const inserted = await db
        .insert(vehicleModel)
        .values({ makeId, name: modelName, slug: slugify(modelName) })
        .onConflictDoNothing()
        .returning({ id: vehicleModel.id });
      addedModels += inserted.length;
    }
  }
  console.log(`Vehicles: ${addedMakes} makes, ${addedModels} models added`);

  const SERVICES: Array<{
    name: string;
    category: string;
    summary: string;
    durationMinutes: number;
    basePriceMinor: number;
    priceIsFrom: boolean;
    icon: string;
  }> = [
    {
      name: "Oil & Filter Change",
      category: "Maintenance",
      summary: "Synthetic oil, new filter and a 25-point inspection.",
      durationMinutes: 45,
      basePriceMinor: 55000,
      priceIsFrom: true,
      icon: "droplet",
    },
    {
      name: "Computer Diagnostics",
      category: "Diagnostics",
      summary: "Full OBD-II scan with a written fault report.",
      durationMinutes: 30,
      basePriceMinor: 30000,
      priceIsFrom: false,
      icon: "gauge",
    },
    {
      name: "Brake Service",
      category: "Brakes",
      summary: "Pads/discs inspection and replacement, brake fluid check.",
      durationMinutes: 90,
      basePriceMinor: 40000,
      priceIsFrom: true,
      icon: "disc",
    },
    {
      name: "AC Service & Regas",
      category: "Air Conditioning",
      summary: "Leak test, refrigerant recharge and cabin filter.",
      durationMinutes: 60,
      basePriceMinor: 65000,
      priceIsFrom: true,
      icon: "snowflake",
    },
    {
      name: "Wheel Alignment & Balancing",
      category: "Tyres",
      summary: "Four-wheel alignment and balancing.",
      durationMinutes: 60,
      basePriceMinor: 35000,
      priceIsFrom: false,
      icon: "circle-dot",
    },
    {
      name: "Full Vehicle Service",
      category: "Maintenance",
      summary: "Manufacturer-schedule service: oil, filters, plugs, fluids, inspection.",
      durationMinutes: 180,
      basePriceMinor: 150000,
      priceIsFrom: true,
      icon: "wrench",
    },
  ];

  let addedServices = 0;
  for (const [i, s] of SERVICES.entries()) {
    const inserted = await db
      .insert(service)
      .values({ ...s, slug: slugify(s.name), sortOrder: i })
      .onConflictDoNothing()
      .returning({ id: service.id });
    addedServices += inserted.length;
  }
  console.log(`Services: ${addedServices} added`);

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
