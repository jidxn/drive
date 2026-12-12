import { BadgeCheck, MailWarning } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ProfileForm } from "@/features/auth/client/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { requireUserPage } from "@/shared/authz/session";

export const metadata: Metadata = { title: "Profile" };

export default function AccountPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Profile</CardTitle>
        <CardDescription>How we address you and reach you about orders and bookings.</CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <Profile />
        </Suspense>
      </CardContent>
    </Card>
  );
}

async function Profile() {
  const user = await requireUserPage("/account");
  return (
    <div className="space-y-6">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        {user.emailVerified ? (
          <BadgeCheck className="size-5 text-success" />
        ) : (
          <MailWarning className="size-5 text-warning" />
        )}
        <span className="font-semibold text-ink">{user.email}</span>
        <span className="text-neutral">{user.emailVerified ? "· verified" : "· not verified yet"}</span>
      </p>
      <ProfileForm initial={{ name: user.name ?? "", phone: user.phone ?? "" }} />
    </div>
  );
}
