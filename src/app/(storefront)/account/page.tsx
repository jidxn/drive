import { BadgeCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ProfileForm } from "@/features/auth/client/profile-form";
import { VerifyEmail } from "@/features/auth/client/verify-email";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import {
  ButtonSkeleton,
  FieldSkeleton,
  IconSkeleton,
  LoadingRegion,
  TextSkeleton,
} from "@/shared/components/common/skeletons";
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
        <Suspense fallback={<ProfileSkeleton />}>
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
      {user.emailVerified || !user.email ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <BadgeCheck className="size-5 text-success" />
          <span className="font-semibold text-ink">{user.email}</span>
          <span className="text-neutral">· verified</span>
        </p>
      ) : (
        <VerifyEmail email={user.email} />
      )}
      <ProfileForm initial={{ name: user.name ?? "", phone: user.phone ?? "" }} />
    </div>
  );
}

/** Same shape as the loaded profile: email line, name and phone fields, save button. */
function ProfileSkeleton() {
  return (
    <LoadingRegion label="Loading your profile" className="space-y-6">
      <div className="flex items-center gap-2">
        <IconSkeleton className="rounded-full" />
        <TextSkeleton className="w-52" />
        <TextSkeleton className="w-20" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldSkeleton />
        <FieldSkeleton hint />
        <ButtonSkeleton className="w-32 sm:col-span-2" />
      </div>
    </LoadingRegion>
  );
}
