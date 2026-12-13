import { Section } from "@/features/admin/settings/client/settings-forms";
import { FormSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";

export default function Loading() {
  return (
    <Section title="Order notifications" description="Who gets told about new orders, and how.">
      <FormSectionSkeleton fields={1} toggles={2} />
    </Section>
  );
}
