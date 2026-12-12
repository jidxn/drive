/**
 * The staff permission matrix: the single source of truth. `npm run db:seed`
 * syncs the role / permission / role_permission tables to match this file.
 *
 * Plain data, no server imports, so client components can use the types and
 * labels too. Permission keys are strings in the database (not an enum), so
 * adding one needs a seed run, not a migration.
 */

export const ROLE_NAMES = ["Owner", "Admin", "Manager", "Cashier", "Technician", "Viewer"] as const;
export type RoleName = (typeof ROLE_NAMES)[number];

export const PERMISSION_KEYS = [
  "products.read",
  "products.manage",
  "inventory.adjust",
  "orders.read",
  "orders.manage",
  "purchases.manage",
  "suppliers.manage",
  "customers.manage",
  "services.manage",
  "bookings.manage",
  "workorders.manage",
  "finance.view",
  "finance.manage",
  "reports.view",
  "reviews.moderate",
  "settings.manage",
  "users.invite",
  "users.remove",
  "billing.manage",
] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  "products.read": "View the catalog",
  "products.manage": "Create and edit products",
  "inventory.adjust": "Adjust stock levels",
  "orders.read": "View orders",
  "orders.manage": "Fulfil, refund and record sales",
  "purchases.manage": "Manage purchase orders",
  "suppliers.manage": "Manage suppliers",
  "customers.manage": "Manage customers",
  "services.manage": "Manage workshop services",
  "bookings.manage": "Manage workshop bookings",
  "workorders.manage": "Manage work orders",
  "finance.view": "View finance",
  "finance.manage": "Record income, expenses and invoices",
  "reports.view": "View reports and analytics",
  "reviews.moderate": "Moderate reviews",
  "settings.manage": "Change store settings",
  "users.invite": "Invite team members",
  "users.remove": "Change roles and remove team members",
  "billing.manage": "Manage billing and payment settings",
};

export const ROLE_DESCRIPTIONS: Record<RoleName, string> = {
  Owner: "Full access, including billing and payment settings.",
  Admin: "Full access except billing.",
  Manager: "Runs day-to-day operations: catalog, stock, orders, workshop, reports.",
  Cashier: "Point of sale, orders, customers and bookings.",
  Technician: "Workshop bookings and work orders.",
  Viewer: "Read-only access to catalog, orders and reports.",
};

export const ROLE_PERMISSIONS: Record<RoleName, readonly PermissionKey[]> = {
  Owner: [...PERMISSION_KEYS],
  Admin: PERMISSION_KEYS.filter((k) => k !== "billing.manage"),
  Manager: [
    "products.read",
    "products.manage",
    "inventory.adjust",
    "orders.read",
    "orders.manage",
    "purchases.manage",
    "suppliers.manage",
    "customers.manage",
    "services.manage",
    "bookings.manage",
    "workorders.manage",
    "finance.view",
    "reports.view",
    "reviews.moderate",
  ],
  Cashier: ["products.read", "orders.read", "orders.manage", "customers.manage", "bookings.manage"],
  Technician: ["products.read", "bookings.manage", "workorders.manage"],
  Viewer: ["products.read", "orders.read", "reports.view", "finance.view"],
};

export function isRoleName(value: unknown): value is RoleName {
  return typeof value === "string" && (ROLE_NAMES as readonly string[]).includes(value);
}

/** Only an Owner may grant, change or remove the Owner role. */
export function canAssignRole(actor: RoleName, target: RoleName) {
  return target !== "Owner" || actor === "Owner";
}
