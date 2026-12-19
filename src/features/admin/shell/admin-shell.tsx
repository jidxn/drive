"use client";

import {
  BarChart3,
  Box,
  Boxes,
  CalendarDays,
  Factory,
  Home,
  Menu,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Truck,
  UserCog,
  Users,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import type { PermissionKey } from "@/shared/authz/permissions";
import { Logo } from "@/shared/components/app/logo";
import { ThemeToggle } from "@/shared/components/app/theme-toggle";
import { UserMenu, type MenuUser } from "@/shared/components/app/user-menu";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

import type { AdminNavGroup, AdminNavIcon } from "./nav";
import { QuickCreateModal } from "./quick-create-modal";

const ICONS: Record<AdminNavIcon, LucideIcon> = {
  home: Home,
  box: Box,
  boxes: Boxes,
  bag: ShoppingBag,
  users: Users,
  calendar: CalendarDays,
  wrench: Wrench,
  truck: Truck,
  factory: Factory,
  wallet: Wallet,
  chart: BarChart3,
  star: Star,
  team: UserCog,
  settings: Settings,
};

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({ nav, onNavigate }: { nav: AdminNavGroup[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-5" aria-label="Admin">
      {nav.map((group, gi) => (
        <div key={gi} className="flex flex-col gap-0.5">
          {group.label && (
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-widest text-neutral uppercase">
              {group.label}
            </p>
          )}
          {group.items.map((item) => {
            const Icon = ICONS[item.icon];
            if (item.soon) {
              return (
                <span
                  key={item.href}
                  className="flex h-10 cursor-default items-center gap-3 rounded-md px-3 text-sm font-medium text-neutral/60"
                  aria-disabled="true"
                  title="Coming in a later step"
                >
                  <Icon className="size-4.5 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  <span className="rounded-full border border-border px-1.5 text-[10px] font-semibold tracking-wide uppercase">
                    Soon
                  </span>
                </span>
              );
            }
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                  active ? "bg-primary-soft text-primary" : "text-ink hover:bg-surface-2",
                )}
              >
                <Icon className="size-4.5 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

export function AdminShell({
  user,
  role,
  nav,
  permissions,
  children,
}: {
  user: MenuUser;
  role: string;
  nav: AdminNavGroup[];
  permissions: PermissionKey[];
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const permissionSet = new Set<PermissionKey>(permissions);
  const canManageSettings = permissionSet.has("settings.manage");
  const canManageTeam = permissionSet.has("users.invite");
  const settingsHref = canManageSettings ? "/admin/settings" : "/admin/settings/team";
  const settingsActive = isActive(pathname, "/admin/settings") || isActive(pathname, "/admin/team");

  return (
    <div className="flex min-h-dvh bg-surface">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border lg:flex">
        <div className="flex h-16 items-center gap-2 px-5">
          <Link href="/admin" aria-label="MAXDRIVE admin">
            <Logo height={28} />
          </Link>
          <Badge variant="outline" className="ml-auto">
            Admin
          </Badge>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <NavList nav={nav} />
        </div>
        <div className="border-t border-border p-3">
          <Link
            href="/"
            className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-neutral hover:bg-surface-2 hover:text-ink"
          >
            <Store className="size-4.5" /> View store
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <X /> : <Menu />}
          </Button>
          <Link href="/admin" className="lg:hidden" aria-label="MAXDRIVE admin">
            <Logo height={24} />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm text-neutral sm:inline">{role}</span>
            <QuickCreateModal permissions={permissionSet} />
            {(canManageSettings || canManageTeam) && (
              <Button
                asChild
                variant={settingsActive ? "secondary" : "ghost"}
                size="icon"
                aria-label="Store settings"
                title="Store settings"
              >
                <Link href={settingsHref}>
                  <Settings />
                </Link>
              </Button>
            )}
            <ThemeToggle />
            <UserMenu user={user} />
          </div>
        </header>

        {menuOpen && (
          <div id="admin-mobile-nav" className="border-b border-border p-3 lg:hidden">
            <NavList nav={nav} onNavigate={() => setMenuOpen(false)} />
            <Link
              href="/"
              className="mt-3 flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-neutral hover:bg-surface-2"
            >
              <Store className="size-4.5" /> View store
            </Link>
          </div>
        )}

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
