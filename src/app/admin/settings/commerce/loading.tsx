import { Section } from "@/features/admin/settings/client/settings-forms";
import { FormSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";

export default function Loading() {
  return (
    <Section
      title="Store & checkout"
      description="Delivery, pickup and tax rules applied to every storefront order. Payments are processed by Paystack."
    >
      <FormSectionSkeleton fields={4} toggles={3} />
    </Section>
  );
}
