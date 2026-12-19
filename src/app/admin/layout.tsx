import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminShell } from "@/features/admin/shell/admin-shell";
import { AdminShellSkeleton } from "@/features/admin/shell/admin-shell-skeleton";
import { visibleNav } from "@/features/admin/shell/nav";
import { requireStaffPage } from "@/shared/authz/session";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · MAXDRIVE Admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}

/**
 * The staff gate. Signed out: sign-in (src/proxy.ts usually redirects first).
 * Signed in without a staff_member row: 404, so the admin area doesn't reveal
 * itself. Pages render only inside this gate, and every admin page and action
 * checks permissions again itself.
 */
async function AdminGate({ children }: { children: React.ReactNode }) {
  const staff = await requireStaffPage("/admin");
  return (
    <AdminShell
      user={{ name: staff.user.name, email: staff.user.email, photoUrl: staff.user.photoUrl, isStaff: true }}
      role={staff.role}
      nav={visibleNav(staff.permissions)}
      permissions={[...staff.permissions]}
    >
      {children}
    </AdminShell>
  );
}
