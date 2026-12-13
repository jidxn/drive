import type { Metadata } from "next";
import { Suspense } from "react";

import { NotificationSettingsForm, Section } from "@/features/admin/settings/client/settings-forms";
import { FormSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";
import { requireStaffPage } from "@/shared/authz/session";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsSettingsPage() {
  return (
    <Section title="Order notifications" description="Who gets told about new orders, and how.">
      <Suspense fallback={<FormSectionSkeleton fields={1} toggles={2} />}>
        <NotificationsSection />
      </Suspense>
    </Section>
  );
}

async function NotificationsSection() {
  await requireStaffPage("/admin/settings/notifications", "settings.manage");
  const s = await getStoreSettingsUncached();
  return (
    <NotificationSettingsForm
      defaultValues={{
        emailNotificationsEnabled: s.emailNotificationsEnabled,
        whatsappNotificationsEnabled: s.whatsappNotificationsEnabled,
        orderAlertEmail: s.orderAlertEmail ?? "",
      }}
    />
  );
}
