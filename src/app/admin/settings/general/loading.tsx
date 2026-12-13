import { Section } from "@/features/admin/settings/client/settings-forms";
import { FormSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";

export default function Loading() {
  return (
    <Section title="Business details" description="Shown on the storefront, receipts, invoices and emails.">
      <FormSectionSkeleton fields={10} />
    </Section>
  );
}
