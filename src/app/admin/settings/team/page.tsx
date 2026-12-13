import type { Metadata } from "next";
import { Suspense } from "react";

import { Section } from "@/features/admin/settings/client/settings-forms";
import {
  ActivitySection,
  ActivitySkeleton,
  InvitationsSection,
  InviteSection,
  InviteSkeleton,
  MembersSection,
  RowsSkeleton,
} from "@/features/admin/team/server/team-sections";
import { requireStaffPage } from "@/shared/authz/session";
import { Message } from "@/shared/components/common/message";

export const metadata: Metadata = { title: "Team & roles" };

const RETURN_TO = "/admin/settings/team";

export default function TeamSettingsPage() {
  return (
    <Suspense
      fallback={
        <Section title="Team & roles" description="Invite staff and control what each person can access.">
          <RowsSkeleton rows={3} label="Loading team" />
        </Section>
      }
    >
      <TeamSettingsContent />
    </Suspense>
  );
}

async function TeamSettingsContent() {
  const staff = await requireStaffPage(RETURN_TO, "settings.manage");
  if (!staff.permissions.has("users.invite")) {
    return (
      <Section title="Team & roles">
        <Message variant="info">Your role can&apos;t manage the team.</Message>
      </Section>
    );
  }

  return (
    <>
      <Section title="Team & roles" description="Invite staff and control what each person can access.">
        <Suspense fallback={<InviteSkeleton />}>
          <InviteSection returnTo={RETURN_TO} />
        </Suspense>
      </Section>

      <Section title="Members" description="Everyone with access to the admin.">
        <Suspense fallback={<RowsSkeleton rows={3} label="Loading members" />}>
          <MembersSection returnTo={RETURN_TO} />
        </Suspense>
      </Section>

      <Section title="Pending invitations" description="Links that haven't been used yet. They expire after 7 days.">
        <Suspense fallback={<RowsSkeleton rows={1} label="Loading invitations" />}>
          <InvitationsSection returnTo={RETURN_TO} />
        </Suspense>
      </Section>

      <Section title="Recent activity" description="Invitations, role changes and removals, newest first.">
        <Suspense fallback={<ActivitySkeleton />}>
          <ActivitySection returnTo={RETURN_TO} />
        </Suspense>
      </Section>
    </>
  );
}
