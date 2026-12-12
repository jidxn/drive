import { sql } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";

import { SecurityPanel } from "@/features/auth/client/security-panel";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { requireUserPage } from "@/shared/authz/session";
import { db } from "@/shared/db";

export const metadata: Metadata = { title: "Sign-in & security" };

export default function SecurityPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Security />
    </Suspense>
  );
}

async function Security() {
  const user = await requireUserPage("/account/security");
  // Google-only accounts have no password to change. Neon Auth stores credentials
  // in neon_auth.account (read-only here; we never write to neon_auth).
  const result = await db.execute<{ has: boolean }>(
    sql`select exists(select 1 from neon_auth.account where "userId" = ${user.authUid} and "providerId" = 'credential') as has`,
  );
  return <SecurityPanel hasPassword={Boolean(result.rows[0]?.has)} />;
}
