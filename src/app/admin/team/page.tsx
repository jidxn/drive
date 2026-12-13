import type { Metadata } from "next";
import { Suspense } from "react";

import {
  ActivitySection,
  ActivitySkeleton,
  InvitationsSection,
  InviteSection,
  InviteSkeleton,
  MembersSection,
  RowsSkeleton,
} from "@/features/admin/team/server/team-sections";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";

export const metadata: Metadata = { title: "Team" };

const RETURN_TO = "/admin/team";

export default function TeamPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">Team</h1>
        <p className="mt-1 text-neutral">Invite staff, set their roles and see who changed what.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Invite someone</CardTitle>
          <CardDescription>They join with the role you pick once they accept with that email address.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<InviteSkeleton />}>
            <InviteSection returnTo={RETURN_TO} />
          </Suspense>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Members</CardTitle>
          <CardDescription>Everyone with access to the admin.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<RowsSkeleton rows={3} label="Loading members" />}>
            <MembersSection returnTo={RETURN_TO} />
          </Suspense>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Pending invitations</CardTitle>
          <CardDescription>Links that haven&apos;t been used yet. They expire after 7 days.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<RowsSkeleton rows={1} label="Loading invitations" />}>
            <InvitationsSection returnTo={RETURN_TO} />
          </Suspense>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent activity</CardTitle>
          <CardDescription>Invitations, role changes and removals, newest first.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<ActivitySkeleton />}>
            <ActivitySection returnTo={RETURN_TO} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
