"use server";

import { and, count, eq, gt, sql, TransactionRollbackError } from "drizzle-orm";
import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { writeAudit } from "@/shared/authz/audit";
import { requireCan } from "@/shared/authz/can";
import { getCurrentUser } from "@/shared/authz/session";
import { canAssignRole, isRoleName, ROLE_NAMES, type RoleName } from "@/shared/authz/permissions";
import { siteConfig } from "@/shared/config/site";
import { db, type DbOrTx } from "@/shared/db";
import { appUser, invitation, role, staffMember } from "@/shared/db/schema";
import { notifyStaffInvitation } from "@/shared/lib/notifications/dispatch";

import { hashInvitationToken, INVITATION_TTL_DAYS, isTokenShaped, newInvitationToken } from "./invitations";

/*
 * Team management. Every action re-checks permissions itself (requireCan),
 * because server actions are public endpoints. Every change to who is staff,
 * or with which role, is written to audit_log in the same transaction.
 */

export type ActionResult<T = undefined> =
  ({ success: true } & (T extends undefined ? unknown : { data: T })) | { success: false; error: string };

const fail = (error: string) => ({ success: false, error }) as const;

const inviteSchema = z.object({
  email: z.email("Enter a valid email address.").max(160, "That email is too long."),
  roleName: z.enum(ROLE_NAMES, "Choose a role."),
});

/** Create an invitation and return its link (shown once; only a hash is stored). */
export async function createInvitation(input: {
  email: string;
  roleName: string;
}): Promise<ActionResult<{ inviteUrl: string; email: string; role: RoleName }>> {
  const auth = await requireCan("users.invite");
  if (!auth.ok) return fail(auth.error);
  const { staff } = auth;

  const parsed = inviteSchema.safeParse({ email: input.email?.trim().toLowerCase(), roleName: input.roleName });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form.");
  const { email, roleName } = parsed.data;
  if (!canAssignRole(staff.role, roleName)) return fail("Only an Owner can invite another Owner.");

  const target = await db.query.role.findFirst({ where: eq(role.name, roleName) });
  if (!target) return fail("Roles aren't set up yet. Run `npm run db:seed`.");

  const [existing] = await db
    .select({ id: staffMember.id })
    .from(staffMember)
    .innerJoin(appUser, eq(appUser.id, staffMember.userId))
    .where(sql`lower(${appUser.email}) = ${email}`)
    .limit(1);
  if (existing) return fail("That person is already on the team.");

  const pending = await db.query.invitation.findFirst({
    where: and(eq(invitation.email, email), eq(invitation.status, "pending"), gt(invitation.expiresAt, new Date())),
  });
  if (pending) return fail("There's already a pending invitation for that email. Revoke it to make a new link.");

  const { token, tokenHash } = newInvitationToken();
  await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(invitation)
      .values({
        email,
        roleId: target.id,
        tokenHash,
        invitedByUserId: staff.user.id,
        expiresAt: new Date(Date.now() + INVITATION_TTL_DAYS * 86_400_000),
      })
      .returning({ id: invitation.id });
    await writeAudit(tx, {
      actor: staff.user,
      action: "staff.invite",
      entityType: "invitation",
      entityId: row.id,
      metadata: { email, role: roleName },
    });
  });

  const inviteUrl = `${siteConfig.url.replace(/\/$/, "")}/invite/${token}`;
  after(() =>
    notifyStaffInvitation({
      email,
      roleName,
      invitedBy: staff.user.name || staff.user.email || "MAXDRIVE Admin",
      inviteUrl,
    }),
  );

  refresh();
  return {
    success: true,
    data: { inviteUrl, email, role: roleName },
  };
}

export async function revokeInvitation(invitationId: string): Promise<ActionResult> {
  const auth = await requireCan("users.invite");
  if (!auth.ok) return fail(auth.error);
  if (!z.uuid().safeParse(invitationId).success) return fail("Invitation not found.");

  const done = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(invitation)
      .set({ status: "revoked" })
      .where(and(eq(invitation.id, invitationId), eq(invitation.status, "pending")))
      .returning({ id: invitation.id, email: invitation.email });
    if (!row) return false;
    await writeAudit(tx, {
      actor: auth.staff.user,
      action: "staff.invite_revoke",
      entityType: "invitation",
      entityId: row.id,
      metadata: { email: row.email },
    });
    return true;
  });
  if (!done) return fail("That invitation is no longer pending.");

  refresh();
  return { success: true };
}

async function ownerCount(tx: DbOrTx) {
  const [row] = await tx
    .select({ n: count() })
    .from(staffMember)
    .innerJoin(role, eq(role.id, staffMember.roleId))
    .where(eq(role.name, "Owner"));
  return row.n;
}

/** Serialise owner-affecting changes so two requests can't remove the last Owner together. */
async function lockTeam(tx: DbOrTx) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext('maxdrive:team'))`);
}

export async function changeStaffRole(input: { staffId: string; roleName: string }): Promise<ActionResult> {
  const auth = await requireCan("users.remove");
  if (!auth.ok) return fail(auth.error);
  const { staff } = auth;
  const { staffId, roleName } = input;
  if (!isRoleName(roleName)) return fail("Choose a valid role.");
  if (!z.uuid().safeParse(staffId).success) return fail("Team member not found.");
  if (staffId === staff.staffId) return fail("You can't change your own role.");
  if (!canAssignRole(staff.role, roleName)) return fail("Only an Owner can grant the Owner role.");

  const result = await db.transaction(async (tx) => {
    await lockTeam(tx);
    const member = await tx.query.staffMember.findFirst({
      where: eq(staffMember.id, staffId),
      with: { role: { columns: { name: true } }, user: { columns: { email: true } } },
    });
    if (!member) return "Team member not found.";
    if (member.role.name === roleName) return null;
    if (member.role.name === "Owner" && staff.role !== "Owner") return "Only an Owner can change another Owner's role.";
    if (member.role.name === "Owner" && (await ownerCount(tx)) <= 1) return "There must always be at least one Owner.";

    const target = await tx.query.role.findFirst({ where: eq(role.name, roleName) });
    if (!target) return "Choose a valid role.";
    await tx.update(staffMember).set({ roleId: target.id }).where(eq(staffMember.id, staffId));
    await writeAudit(tx, {
      actor: staff.user,
      action: "staff.role_change",
      entityType: "staff_member",
      entityId: staffId,
      metadata: { email: member.user.email, from: member.role.name, to: roleName },
    });
    return null;
  });
  if (result) return fail(result);

  refresh();
  return { success: true };
}

export async function removeStaff(staffId: string): Promise<ActionResult> {
  const auth = await requireCan("users.remove");
  if (!auth.ok) return fail(auth.error);
  const { staff } = auth;
  if (!z.uuid().safeParse(staffId).success) return fail("Team member not found.");
  if (staffId === staff.staffId) return fail("You can't remove yourself.");

  const result = await db.transaction(async (tx) => {
    await lockTeam(tx);
    const member = await tx.query.staffMember.findFirst({
      where: eq(staffMember.id, staffId),
      with: { role: { columns: { name: true } }, user: { columns: { email: true } } },
    });
    if (!member) return "Team member not found.";
    if (member.role.name === "Owner" && staff.role !== "Owner") return "Only an Owner can remove another Owner.";
    if (member.role.name === "Owner" && (await ownerCount(tx)) <= 1) return "There must always be at least one Owner.";

    await tx.delete(staffMember).where(eq(staffMember.id, staffId));
    await writeAudit(tx, {
      actor: staff.user,
      action: "staff.remove",
      entityType: "staff_member",
      entityId: staffId,
      metadata: { email: member.user.email, role: member.role.name },
    });
    return null;
  });
  if (result) return fail(result);

  refresh();
  return { success: true };
}

/**
 * Accept an invitation as the signed-in user. The invitation is bound to its
 * email address, which must match the account and be verified.
 */
export async function acceptInvitation(token: string): Promise<ActionResult> {
  // fresh: check the live session (and email verification), not the cached cookie.
  const user = await getCurrentUser(true);
  if (!user) return fail("Sign in to accept this invitation.");
  if (!isTokenShaped(token)) return fail("That invitation link isn't valid.");

  const invite = await db.query.invitation.findFirst({
    where: eq(invitation.tokenHash, hashInvitationToken(token)),
    with: { role: { columns: { name: true } } },
  });
  if (!invite) return fail("That invitation link isn't valid.");
  if (invite.status === "accepted") return fail("This invitation has already been used.");
  if (invite.status === "revoked") return fail("This invitation was withdrawn. Ask for a new one.");
  if (invite.status === "expired" || invite.expiresAt <= new Date()) {
    return fail("This invitation has expired. Ask for a new one.");
  }
  if (!user.email || user.email.toLowerCase() !== invite.email) {
    return fail(`This invitation is for ${invite.email}. Sign in with that email to accept it.`);
  }
  if (!user.emailVerified) return fail("Verify your email address first, then accept the invitation.");

  const result = await db
    .transaction(async (tx) => {
      // Claim the invitation atomically: only one request can flip it from pending.
      const [claimed] = await tx
        .update(invitation)
        .set({ status: "accepted", acceptedAt: new Date() })
        .where(
          and(eq(invitation.id, invite.id), eq(invitation.status, "pending"), gt(invitation.expiresAt, new Date())),
        )
        .returning({ id: invitation.id });
      if (!claimed) return "This invitation has already been used.";

      const [member] = await tx
        .insert(staffMember)
        .values({ userId: user.id, roleId: invite.roleId })
        .onConflictDoNothing({ target: staffMember.userId })
        .returning({ id: staffMember.id });
      // Already staff: don't silently change their role (that could demote an Owner).
      if (!member) tx.rollback(); // undoes the claim; caught below

      await writeAudit(tx, {
        actor: user,
        action: "staff.join",
        entityType: "staff_member",
        entityId: member.id,
        metadata: { email: invite.email, role: invite.role.name, invitationId: invite.id },
      });
      return null;
    })
    .catch((err: unknown) => {
      if (err instanceof TransactionRollbackError) return "You're already on the team.";
      throw err;
    });
  if (result) return fail(result);

  return { success: true };
}
