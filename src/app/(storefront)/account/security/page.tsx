import { sql } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ChangePasswordForm } from "@/features/auth/client/change-password-form";
import { SessionsPanel } from "@/features/auth/client/sessions-panel";
import { Message } from "@/shared/components/common/message";
import { ButtonSkeleton, FieldSkeleton, LoadingRegion } from "@/shared/components/common/skeletons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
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

/** Same shape as the form: two fields side by side (new password has a hint), then the button. */
function PasswordFormSkeleton() {
  return (
    <LoadingRegion label="Loading" className="grid gap-4 sm:grid-cols-2">
      <FieldSkeleton />
      <FieldSkeleton hint />
      <ButtonSkeleton className="w-44 sm:col-span-2" />
    </LoadingRegion>
  );
}
