import type { Metadata } from "next";
import { Suspense } from "react";

import { Section } from "@/features/admin/settings/client/settings-forms";
import { WorkshopSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";
import { WorkshopSettingsForm } from "@/features/admin/settings/client/workshop-settings-form";
import { requireStaffPage } from "@/shared/authz/session";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Workshop & bookings" };

export default function WorkshopSettingsPage() {
  return (
    <Section
      title="Workshop & bookings"
      description="Controls which time slots customers can book online. Opening hours also show on the website."
    >
      <Suspense fallback={<WorkshopSectionSkeleton />}>
        <WorkshopSection />
      </Suspense>
    </Section>
  );
}

async function WorkshopSection() {
  await requireStaffPage("/admin/settings/workshop", "settings.manage");
  const s = await getStoreSettingsUncached();
  return (
    <WorkshopSettingsForm
      defaultValues={{
        onlineBookingEnabled: s.onlineBookingEnabled,
        timezone: s.timezone,
        bookingSlotMinutes: s.bookingSlotMinutes,
        workshopBays: s.workshopBays,
        bookingLeadMinutes: s.bookingLeadMinutes,
        bookingWindowDays: s.bookingWindowDays,
        openingHours: s.openingHours,
      }}
    />
  );
}
