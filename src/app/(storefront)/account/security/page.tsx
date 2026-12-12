import { sql } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ChangePasswordForm } from "@/features/auth/client/change-password-form";
import { SessionsPanel } from "@/features/auth/client/sessions-panel";
import { Message } from "@/shared/components/common/message";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { requireUserPage } from "@/shared/authz/session";
import { db } from "@/shared/db";

export const metadata: Metadata = { title: "Sign-in & security" };

/**
 * Two sections with fixed headers that render immediately (static shell).
 * Only the data-dependent parts load: the password form (it depends on whether
 * the account has a password) and the session list with its buttons.
 */
export default function SecurityPage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Password</CardTitle>
          <CardDescription>Changing your password signs you out on every other device.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<PasswordFormSkeleton />}>
            <PasswordSection />
          </Suspense>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Where you're signed in</CardTitle>
          <CardDescription>Sign out anywhere you don't recognise.</CardDescription>
        </CardHeader>
        <CardContent>
          <SessionsPanel />
        </CardContent>
      </Card>
    </div>
  );
}

async function PasswordSection() {
  const user = await requireUserPage("/account/security");
  // Google-only accounts have no password to change. Neon Auth stores credentials
  // in neon_auth.account (read-only here; we never write to neon_auth).
  const result = await db.execute<{ has: boolean }>(
    sql`select exists(select 1 from neon_auth.account where "userId" = ${user.authUid} and "providerId" = 'credential') as has`,
  );
  if (!result.rows[0]?.has) {
    return (
      <Message variant="info">
        You sign in with Google, so there's no password to change. To add one, use “Forgot password?” on the sign-in
        page.
      </Message>
    );
  }
  return <ChangePasswordForm />;
}

/** Same shape as the form: two labelled fields side by side, then the button. */
function PasswordFormSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2" aria-busy="true" aria-label="Loading">
      {[0, 1].map((i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-44 rounded-full sm:col-span-2" />
    </div>
  );
}
