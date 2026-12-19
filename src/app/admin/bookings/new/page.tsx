import type { Metadata } from "next";
import { Suspense } from "react";

import { listVehicleOptions } from "@/features/admin/products/server/queries";
import { BookingWizard } from "@/features/workshop/client/booking-wizard";
import { listActiveServices } from "@/features/workshop/server/queries";
import { bookingDays } from "@/features/workshop/wizard-data";
import { requireStaffPage } from "@/shared/authz/session";
import { BackLink } from "@/shared/components/admin/panel";
import { PageHeader, PageTitle } from "@/shared/components/common/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "New booking" };

export default function NewBookingPage() {
  return (
    <div className="space-y-6">
      <BackLink href="/admin/bookings">Bookings</BackLink>
      <PageHeader>
        <PageTitle description="Book a phone or walk-in customer into the workshop schedule.">New booking</PageTitle>
      </PageHeader>
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <Skeleton className="h-96 rounded-xl" />
            <Skeleton className="h-72 rounded-xl" />
          </div>
        }
      >
        <NewBookingSection />
      </Suspense>
    </div>
  );
}

async function NewBookingSection() {
  await requireStaffPage("/admin/bookings/new", "bookings.manage");
  const [settings, services, makes] = await Promise.all([
    getStoreSettingsUncached(),
    listActiveServices(),
    listVehicleOptions(),
  ]);

  return (
    <BookingWizard
      mode="staff"
      services={services.map((s) => ({
        id: s.id,
        name: s.name,
        summary: s.summary,
        category: s.category,
        icon: s.icon,
        durationMinutes: s.durationMinutes,
        basePriceMinor: s.basePriceMinor,
        priceIsFrom: s.priceIsFrom,
      }))}
      makes={makes}
      days={bookingDays(settings, Math.max(settings.bookingWindowDays, 30))}
      currency={settings.currency}
    />
  );
}
