import "server-only";

import { and, asc, desc, eq, gt, like } from "drizzle-orm";

import { db } from "@/shared/db";
import type { RoleName } from "@/shared/authz/permissions";
import { appUser, auditLog, invitation, role, staffMember } from "@/shared/db/schema";

export type TeamMember = {
  staffId: string;
  name: string | null;
  email: string | null;
  photoUrl: string | null;
  role: RoleName;
  jobTitle: string | null;
  joinedAt: Date;
};

export async function listMembers(): Promise<TeamMember[]> {
  return db
    .select({
      staffId: staffMember.id,
      name: appUser.name,
      email: appUser.email,
      photoUrl: appUser.photoUrl,
      role: role.name,
      jobTitle: staffMember.jobTitle,
      joinedAt: staffMember.createdAt,
    })
    .from(staffMember)
    .innerJoin(appUser, eq(appUser.id, staffMember.userId))
    .innerJoin(role, eq(role.id, staffMember.roleId))
    .orderBy(asc(staffMember.createdAt));
}

export type PendingInvitation = { id: string; email: string; role: RoleName; expiresAt: Date; createdAt: Date };

/** Pending, unexpired invitations, newest first. */
export async function listPendingInvitations(): Promise<PendingInvitation[]> {
  return db
    .select({
      id: invitation.id,
      email: invitation.email,
      role: role.name,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
    })
    .from(invitation)
    .innerJoin(role, eq(role.id, invitation.roleId))
    .where(and(eq(invitation.status, "pending"), gt(invitation.expiresAt, new Date())))
    .orderBy(desc(invitation.createdAt));
}

export type TeamActivity = {
  id: string;
  action: string;
  actorEmail: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: Date;
};

/** Recent staff.* audit entries for the Team page. */
export async function listTeamActivity(limit = 15): Promise<TeamActivity[]> {
  return db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      actorEmail: auditLog.actorEmail,
      metadata: auditLog.metadata,
      createdAt: auditLog.createdAt,
    })
    .from(auditLog)
    .where(like(auditLog.action, "staff.%"))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
}
