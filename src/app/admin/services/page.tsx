import { Wrench } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { CATEGORY_ICONS, type CategoryIconKey } from "@/features/admin/products/category-icons";
import { ServicesManager } from "@/features/workshop/client/services-manager";
import { listAllServices } from "@/features/workshop/server/queries";
import { requireStaffPage } from "@/shared/authz/session";
import { PageHeader, PageTitle } from "@/shared/components/common/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Workshop services" };

export default function AdminServicesPage() {
  return (
    <div className="space-y-6">
      <PageHeader>
        <PageTitle icon={Wrench} description="Services customers can book online and staff can schedule.">
          Services
        </PageTitle>
      </PageHeader>
      <Suspense
        fallback={
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        }
      >
        <AdminServicesSection />
      </Suspense>
    </div>
  );
}

async function AdminServicesSection() {
  await requireStaffPage("/admin/services", "services.manage");
  const [settings, rows] = await Promise.all([getStoreSettingsUncached(), listAllServices()]);

  return (
    <ServicesManager
      currency={settings.currency}
      services={rows.map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category ?? "",
        summary: s.summary ?? "",
        description: s.description ?? "",
        durationMinutes: s.durationMinutes,
        basePriceMinor: s.basePriceMinor,
        priceIsFrom: s.priceIsFrom,
        icon: (CATEGORY_ICONS as readonly string[]).includes(s.icon ?? "") ? (s.icon as CategoryIconKey) : null,
        isActive: s.isActive,
        sortOrder: s.sortOrder,
      }))}
    />
  );
}
