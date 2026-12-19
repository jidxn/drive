import type { Metadata } from "next";
import { Suspense } from "react";

import { NotificationTestPanel } from "@/features/admin/settings/client/notification-test-panel";
import { NotificationSettingsForm, Section } from "@/features/admin/settings/client/settings-forms";
import { FormSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";
import { requireStaffPage } from "@/shared/authz/session";
import { isEmailConfigured } from "@/shared/lib/notifications/email";
import { isWhatsAppConfigured } from "@/shared/lib/notifications/whatsapp";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsSettingsPage() {
  return (
    <Section title="Order notifications" description="Who gets told about new orders, bookings, and invoices, and how.">
      <Suspense fallback={<FormSectionSkeleton fields={1} toggles={2} />}>
        <NotificationsSection />
      </Suspense>
    </Section>
  );
}

async function NotificationsSection() {
  const { user } = await requireStaffPage("/admin/settings/notifications", "settings.manage");
  const s = await getStoreSettingsUncached();
  return (
    <div className="space-y-6">
      <NotificationSettingsForm
        defaultValues={{
          emailNotificationsEnabled: s.emailNotificationsEnabled,
          whatsappNotificationsEnabled: s.whatsappNotificationsEnabled,
          orderAlertEmail: s.orderAlertEmail ?? "",
        }}
      />
      <NotificationTestPanel
        emailConfigured={isEmailConfigured()}
        whatsappConfigured={isWhatsAppConfigured()}
        defaultEmail={s.orderAlertEmail || user.email || ""}
        defaultPhone={s.whatsappPhone || s.phone || ""}
      />
    </div>
  );
}
