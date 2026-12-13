import { Section } from "@/features/admin/settings/client/settings-forms";
import { WorkshopSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";

export default function Loading() {
  return (
    <Section
      title="Workshop & bookings"
      description="Controls which time slots customers can book online. Opening hours also show on the website."
    >
      <WorkshopSectionSkeleton />
    </Section>
  );
}
