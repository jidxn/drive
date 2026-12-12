import { relations } from "drizzle-orm";
import { index, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

import { PERMISSION_KEYS, ROLE_NAMES } from "@/shared/authz/permissions";

import { timestamps } from "./_helpers";
import { appUser } from "./users";

/*
 * Staff and permissions (single-tenant). A user is staff if and only if they
 * have a staff_member row; their permissions come from that row's role.
 * The role/permission matrix lives in shared/authz/permissions.ts and is
 * synced into these tables by `npm run db:seed`.
 */

export const role = pgTable("role", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name", { enum: ROLE_NAMES }).notNull().unique(),
  description: text("description"),
  ...timestamps,
});

export const permission = pgTable("permission", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").$type<(typeof PERMISSION_KEYS)[number]>().notNull().unique(),
  description: text("description"),
  ...timestamps,
});

export const rolePermission = pgTable(
  "role_permission",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permission.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })],
);

/** Staff membership. One row per staff user. */
export const staffMember = pgTable(
  "staff_member",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => appUser.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "restrict" }),
    jobTitle: text("job_title"),
    ...timestamps,
  },
  (t) => [index("staff_member_role_id_idx").on(t.roleId)],
);

export const INVITATION_STATUSES = ["pending", "accepted", "revoked", "expired"] as const;

export const invitation = pgTable(
  "invitation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Stored lower-case. */
    email: text("email").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => role.id, { onDelete: "restrict" }),
    /** SHA-256 of the token in the link; the token itself is never stored. */
    tokenHash: text("token_hash").notNull(),
    invitedByUserId: uuid("invited_by_user_id").references(() => appUser.id, { onDelete: "set null" }),
    status: text("status", { enum: INVITATION_STATUSES }).notNull().default("pending"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("invitation_token_hash_idx").on(t.tokenHash), index("invitation_email_idx").on(t.email)],
);

/** Append-only trail of sensitive staff actions (roles, prices, stock, refunds…). */
export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** app_user.id of whoever did it; kept as plain data so the trail survives user deletion. */
    actorUserId: uuid("actor_user_id"),
    actorEmail: text("actor_email"),
    action: text("action").notNull(), // e.g. "staff.invite", "staff.role_change"
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("audit_log_entity_idx").on(t.entityType, t.entityId),
    index("audit_log_created_at_idx").on(t.createdAt),
  ],
);

export const appUserRelations = relations(appUser, ({ one }) => ({
  staff: one(staffMember, { fields: [appUser.id], references: [staffMember.userId] }),
}));

export const roleRelations = relations(role, ({ many }) => ({
  rolePermissions: many(rolePermission),
  staff: many(staffMember),
}));

export const permissionRelations = relations(permission, ({ many }) => ({
  rolePermissions: many(rolePermission),
}));

export const rolePermissionRelations = relations(rolePermission, ({ one }) => ({
  role: one(role, { fields: [rolePermission.roleId], references: [role.id] }),
  permission: one(permission, { fields: [rolePermission.permissionId], references: [permission.id] }),
}));

export const staffMemberRelations = relations(staffMember, ({ one }) => ({
  user: one(appUser, { fields: [staffMember.userId], references: [appUser.id] }),
  role: one(role, { fields: [staffMember.roleId], references: [role.id] }),
}));

export const invitationRelations = relations(invitation, ({ one }) => ({
  role: one(role, { fields: [invitation.roleId], references: [role.id] }),
  invitedBy: one(appUser, { fields: [invitation.invitedByUserId], references: [appUser.id] }),
}));
