import { Settings } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { SettingsNav } from "@/features/admin/shared/client/settings-nav";
import { requireStaffPage } from "@/shared/authz/session";
import { PageHeader, PageTitle } from "@/shared/components/common/page-header";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsLayout({ children }: LayoutProps<"/admin/settings">) {
  return (
    <div className="space-y-6">
      <PageHeader>
        <PageTitle
          icon={Settings}
          description="Manage how MAXDRIVE runs — business details, checkout, alerts and your team."
        >
          Settings
        </PageTitle>
      </PageHeader>
      <div className="flex flex-col gap-6 lg:flex-row">
        <SettingsNav />
        <div className="min-w-0 flex-1 space-y-6">
          <Suspense>
            <SettingsGate>{children}</SettingsGate>
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function SettingsGate({ children }: { children: React.ReactNode }) {
  await requireStaffPage("/admin/settings", "settings.manage");
  return children;
}
