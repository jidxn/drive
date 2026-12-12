import "server-only";

import { createHash, randomBytes } from "node:crypto";

import { eq } from "drizzle-orm";

import { db } from "@/shared/db";
import { invitation } from "@/shared/db/schema";

export const INVITATION_TTL_DAYS = 7;

/**
 * Invitation links carry a random 256-bit token; only its SHA-256 is stored,
 * so a database leak can't be turned into working invite links.
 */
export function newInvitationToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInvitationToken(token) };
}

export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Plausible token shape (base64url, 43 chars) before touching the database. */
export function isTokenShaped(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

export type InvitationView =
  | { state: "invalid" }
  | { state: "used" | "revoked" | "expired"; email: string }
  | { state: "pending"; email: string; role: string; expiresAt: Date };

/** What /invite/[token] shows. Read-only: accepting is a server action. */
export async function getInvitationView(token: string): Promise<InvitationView> {
  if (!isTokenShaped(token)) return { state: "invalid" };
  const row = await db.query.invitation.findFirst({
    where: eq(invitation.tokenHash, hashInvitationToken(token)),
    with: { role: { columns: { name: true } } },
  });
  if (!row) return { state: "invalid" };
  if (row.status === "accepted") return { state: "used", email: row.email };
  if (row.status === "revoked") return { state: "revoked", email: row.email };
  if (row.status === "expired" || row.expiresAt <= new Date()) return { state: "expired", email: row.email };
  return { state: "pending", email: row.email, role: row.role.name, expiresAt: row.expiresAt };
}
