import type { PermissionKey } from "@/shared/authz/permissions";

export type AdminNavIcon =
  | "home"
  | "box"
  | "boxes"
  | "bag"
  | "users"
  | "calendar"
  | "wrench"
  | "truck"
  | "factory"
  | "wallet"
  | "chart"
  | "star"
  | "team"
  | "settings";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: AdminNavIcon;
  /** Hidden unless the staff member has this permission. */
  permission?: PermissionKey;
  exact?: boolean;
  /** Not built yet: shown greyed out with a "Soon" tag, not a link. */
  soon?: boolean;
};

export type AdminNavGroup = { label: string | null; items: AdminNavItem[] };

export const ADMIN_NAV: AdminNavGroup[] = [
  {
    label: null,
    items: [
      { href: "/admin", label: "Overview", icon: "home", exact: true },
      { href: "/admin/products", label: "Products", icon: "box", permission: "products.read", soon: true },
      { href: "/admin/inventory", label: "Inventory", icon: "boxes", permission: "products.read", soon: true },
      { href: "/admin/orders", label: "Orders", icon: "bag", permission: "orders.read", soon: true },
      { href: "/admin/customers", label: "Customers", icon: "users", permission: "customers.manage", soon: true },
    ],
  },
  {
    label: "Workshop",
    items: [
      { href: "/admin/bookings", label: "Bookings", icon: "calendar", permission: "bookings.manage", soon: true },
      { href: "/admin/services", label: "Services", icon: "wrench", permission: "services.manage", soon: true },
    ],
  },
  {
    label: "Supply",
    items: [
      { href: "/admin/purchases", label: "Purchases", icon: "truck", permission: "purchases.manage", soon: true },
      { href: "/admin/suppliers", label: "Suppliers", icon: "factory", permission: "suppliers.manage", soon: true },
    ],
  },
  {
    label: "Business",
    items: [
      { href: "/admin/finance", label: "Finance", icon: "wallet", permission: "finance.view", soon: true },
      { href: "/admin/reports", label: "Reports", icon: "chart", permission: "reports.view", soon: true },
      { href: "/admin/reviews", label: "Reviews", icon: "star", permission: "reviews.moderate", soon: true },
    ],
  },
  {
    label: "Settings",
    items: [
      { href: "/admin/team", label: "Team", icon: "team", permission: "users.invite" },
      { href: "/admin/settings", label: "Store settings", icon: "settings", permission: "settings.manage", soon: true },
    ],
  },
];

/** The nav filtered to what these permissions allow; empty groups are dropped. */
export function visibleNav(permissions: ReadonlySet<string>): AdminNavGroup[] {
  return ADMIN_NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.permission || permissions.has(i.permission)),
  })).filter((g) => g.items.length > 0);
}
