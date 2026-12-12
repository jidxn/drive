import "server-only";

import type { DbOrTx } from "@/shared/db";
import { auditLog } from "@/shared/db/schema";

import type { CurrentUser } from "./session";

/**
 * Append an audit_log row. Pass the transaction handle when the change itself
 * runs in one, so the change and its record commit (or roll back) together.
 */
export async function writeAudit(
  db: DbOrTx,
  entry: {
    actor: Pick<CurrentUser, "id" | "email"> | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    metadata?: Record<string, unknown>;
  },
) {
  await db.insert(auditLog).values({
    actorUserId: entry.actor?.id ?? null,
    actorEmail: entry.actor?.email ?? null,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? null,
    metadata: entry.metadata ?? null,
  });
}
