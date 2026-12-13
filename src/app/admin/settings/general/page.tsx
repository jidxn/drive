import type { Metadata } from "next";
import { Suspense } from "react";

import { GeneralSettingsForm, Section } from "@/features/admin/settings/client/settings-forms";
import { FormSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";
import { ThemeSelector } from "@/features/admin/shared/client/theme-selector";
import { requireStaffPage } from "@/shared/authz/session";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "General settings" };

export default function GeneralSettingsPage() {
  return (
    <>
      <Section title="Business details" description="Shown on the storefront, receipts, invoices and emails.">
        <Suspense fallback={<FormSectionSkeleton fields={10} />}>
          <GeneralSection />
        </Suspense>
      </Section>
      <Section title="Appearance" description="How the dashboard looks on this device.">
        <ThemeSelector />
      </Section>
    </>
  );
}

async function GeneralSection() {
  await requireStaffPage("/admin/settings/general", "settings.manage");
  const s = await getStoreSettingsUncached();
  return (
    <GeneralSettingsForm
      defaultValues={{
        name: s.name,
        legalName: s.legalName ?? "",
        tagline: s.tagline ?? "",
        description: s.description ?? "",
        email: s.email ?? "",
        phone: s.phone ?? "",
        whatsappPhone: s.whatsappPhone ?? "",
        address: s.address ?? "",
        city: s.city ?? "",
        currency: s.currency,
      }}
    />
  );
}
