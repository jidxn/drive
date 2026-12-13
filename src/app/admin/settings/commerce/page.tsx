import type { Metadata } from "next";
import { Suspense } from "react";

import { CommerceSettingsForm, Section } from "@/features/admin/settings/client/settings-forms";
import { FormSectionSkeleton } from "@/features/admin/settings/client/settings-skeletons";
import { requireStaffPage } from "@/shared/authz/session";
import { Message } from "@/shared/components/common/message";
import { getStoreSettingsUncached } from "@/shared/store/settings";

export const metadata: Metadata = { title: "Store & checkout" };

export default function CommerceSettingsPage() {
  return (
    <Section
      title="Store & checkout"
      description="Delivery, pickup and tax rules applied to every storefront order. Payments are processed by Paystack."
    >
      <Suspense fallback={<FormSectionSkeleton fields={4} toggles={3} />}>
        <CommerceSection />
      </Suspense>
    </Section>
  );
}

async function CommerceSection() {
  const staff = await requireStaffPage("/admin/settings/commerce", "settings.manage");
  const s = await getStoreSettingsUncached();
  const canEdit = staff.permissions.has("billing.manage");

  return (
    <>
      {!canEdit && (
        <Message variant="info" className="mb-4">
          Only the Owner can change checkout and tax settings.
        </Message>
      )}
      <fieldset disabled={!canEdit}>
        <CommerceSettingsForm
          currency={s.currency}
          defaultValues={{
            taxRateBps: s.taxRateBps,
            taxInclusive: s.taxInclusive,
            deliveryEnabled: s.deliveryEnabled,
            pickupEnabled: s.pickupEnabled,
            deliveryFeeMinor: s.deliveryFeeMinor,
            freeDeliveryThresholdMinor: s.freeDeliveryThresholdMinor,
            lowStockThreshold: s.lowStockThreshold,
          }}
        />
      </fieldset>
    </>
  );
}
