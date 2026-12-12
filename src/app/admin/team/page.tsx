import type { Metadata } from "next";
import { Suspense } from "react";

import { InviteForm, MemberControls, RevokeInvitationButton } from "@/features/admin/team/client/team-client";
import {
  listMembers,
  listPendingInvitations,
  listTeamActivity,
  type TeamActivity,
} from "@/features/admin/team/server/queries";
import { canAssignRole, ROLE_DESCRIPTIONS, ROLE_NAMES, type RoleName } from "@/shared/authz/permissions";
import { requireStaffPage } from "@/shared/authz/session";
import { Avatar } from "@/shared/components/app/user-menu";
import {
  BadgeSkeleton,
  ButtonSkeleton,
  FieldSkeleton,
  LoadingRegion,
  TextSkeleton,
} from "@/shared/components/common/skeletons";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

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
            <InviteSection />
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
            <MembersSection />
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
            <InvitationsSection />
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
            <ActivitySection />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

function assignableRoles(actor: RoleName) {
  return ROLE_NAMES.filter((r) => canAssignRole(actor, r));
}

async function InviteSection() {
  const staff = await requireStaffPage(RETURN_TO, "users.invite");
  const roles = assignableRoles(staff.role).map((name) => ({ name, description: ROLE_DESCRIPTIONS[name] }));
  return <InviteForm roles={roles} />;
}

async function MembersSection() {
  const staff = await requireStaffPage(RETURN_TO, "users.invite");
  const members = await listMembers();
  const canEdit = staff.permissions.has("users.remove");
  const roles = assignableRoles(staff.role);

  return (
    <ul className="divide-y divide-border">
      {members.map((m) => {
        const isSelf = m.staffId === staff.staffId;
        const editable = canEdit && !isSelf && canAssignRole(staff.role, m.role);
        const label = m.name || m.email || "this member";
        return (
          <li key={m.staffId} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
            <Avatar user={{ name: m.name, email: m.email, photoUrl: m.photoUrl }} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 truncate font-medium text-ink">
                {m.name || m.email}
                {isSelf && <Badge>You</Badge>}
              </p>
              <p className="truncate text-sm text-neutral">{m.email}</p>
            </div>
            <MemberControls staffId={m.staffId} label={label} role={m.role} roles={roles} editable={editable} />
          </li>
        );
      })}
    </ul>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

async function InvitationsSection() {
  await requireStaffPage(RETURN_TO, "users.invite");
  const invitations = await listPendingInvitations();
  if (!invitations.length) return <p className="text-sm text-neutral">No pending invitations.</p>;
  return (
    <ul className="divide-y divide-border">
      {invitations.map((inv) => (
        <li key={inv.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-ink">{inv.email}</p>
            <p className="text-sm text-neutral">
              {inv.role} · expires {dateFmt.format(inv.expiresAt)}
            </p>
          </div>
          <RevokeInvitationButton invitationId={inv.id} email={inv.email} />
        </li>
      ))}
    </ul>
  );
}

function describeActivity(a: TeamActivity) {
  const m = a.metadata ?? {};
  const who = typeof m.email === "string" ? m.email : "someone";
  switch (a.action) {
    case "staff.invite":
      return `invited ${who} as ${String(m.role)}`;
    case "staff.invite_revoke":
      return `revoked the invitation for ${who}`;
    case "staff.join":
      return `joined as ${String(m.role)}`;
    case "staff.role_change":
      return `changed ${who} from ${String(m.from)} to ${String(m.to)}`;
    case "staff.remove":
      return `removed ${who} (${String(m.role)})`;
    case "staff.grant_owner":
      return `made ${who} an Owner`;
    default:
      return a.action;
  }
}

async function ActivitySection() {
  await requireStaffPage(RETURN_TO, "users.invite");
  const activity = await listTeamActivity();
  if (!activity.length) return <p className="text-sm text-neutral">Nothing yet.</p>;
  return (
    <ul className="space-y-3">
      {activity.map((a) => (
        <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm">
          <p className="text-ink">
            <span className="font-medium">
              {a.actorEmail === "cli:db:grant-owner" ? "Setup script" : (a.actorEmail ?? "Someone")}
            </span>{" "}
            {describeActivity(a)}
          </p>
          <time className="text-neutral" dateTime={a.createdAt.toISOString()}>
            {dateTimeFmt.format(a.createdAt)}
          </time>
        </li>
      ))}
    </ul>
  );
}

function InviteSkeleton() {
  return (
    <LoadingRegion label="Loading invite form" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-start">
        <FieldSkeleton />
        <FieldSkeleton />
        <ButtonSkeleton className="w-32 sm:mt-7" />
      </div>
      <TextSkeleton className="w-72" />
    </LoadingRegion>
  );
}

function RowsSkeleton({ rows, label }: { rows: number; label: string }) {
  return (
    <LoadingRegion label={label} className="divide-y divide-border">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <TextSkeleton className={i % 2 ? "w-28" : "w-36"} />
            <TextSkeleton className="h-3.5 w-48" />
          </div>
          <BadgeSkeleton className="h-8 w-36 rounded-md" />
        </div>
      ))}
    </LoadingRegion>
  );
}

function ActivitySkeleton() {
  return (
    <LoadingRegion label="Loading activity" className="space-y-3">
      {["w-80", "w-64", "w-72"].map((w, i) => (
        <div key={i} className="flex justify-between gap-4">
          <TextSkeleton className={w} />
          <TextSkeleton className="w-24" />
        </div>
      ))}
    </LoadingRegion>
  );
}
