import { ShieldX, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AcceptInvitation } from "@/features/admin/team/client/accept-invitation";
import { getInvitationView } from "@/features/admin/team/server/invitations";
import { VerifyEmail } from "@/features/auth/client/verify-email";
import { getCurrentUser, getStaffContext } from "@/shared/authz/session";
import { Logo } from "@/shared/components/app/logo";
import { ButtonSkeleton, LoadingRegion, TextSkeleton } from "@/shared/components/common/skeletons";
import { Button } from "@/shared/components/ui/button";

export const metadata: Metadata = {
  title: "Team invitation",
  robots: { index: false, follow: false },
  // Keep the secret token out of Referer headers sent to other sites.
  referrer: "no-referrer",
};

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <div className="grid min-h-dvh place-items-center bg-horizon px-4 py-12">
      <div className="w-full max-w-md rounded-card border border-border bg-card p-8 shadow-card">
        <Link href="/" aria-label="MAXDRIVE home" className="mb-8 block w-fit">
          <Logo height={30} />
        </Link>
        <Suspense fallback={<InviteSkeleton />}>
          <Invite params={params} />
        </Suspense>
      </div>
    </div>
  );
}

async function Invite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const view = await getInvitationView(token);

  if (view.state !== "pending") {
    const reason = {
      invalid: "This invitation link isn't valid. Check you copied all of it.",
      used: "This invitation has already been used.",
      revoked: "This invitation was withdrawn.",
      expired: "This invitation has expired.",
    }[view.state];
    return <Unavailable reason={reason} />;
  }

  // fresh: right after verifying their email, the cached session would still say unverified.
  const user = await getCurrentUser(true);
  const returnTo = `/invite/${token}`;

  if (!user) {
    const q = `next=${encodeURIComponent(returnTo)}&email=${encodeURIComponent(view.email)}`;
    return (
      <Intro role={view.role} email={view.email}>
        <div className="grid gap-3">
          <Button asChild size="lg">
            <Link href={`/sign-up?${q}`}>Create an account</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={`/sign-in?${q}`}>I already have an account</Link>
          </Button>
        </div>
        <p className="text-sm text-neutral">Use {view.email}. The invitation only works with that address.</p>
      </Intro>
    );
  }

  if (await getStaffContext(true)) {
    return (
      <Intro role={view.role} email={view.email}>
        <p className="text-sm text-neutral">You&apos;re already on the team.</p>
        <Button asChild size="lg">
          <Link href="/admin">Open the dashboard</Link>
        </Button>
      </Intro>
    );
  }

  if (user.email?.toLowerCase() !== view.email) {
    return (
      <Intro role={view.role} email={view.email}>
        <p className="text-sm text-ink">
          You&apos;re signed in as <span className="font-semibold">{user.email}</span>, but this invitation is for{" "}
          <span className="font-semibold">{view.email}</span>. Sign out, then sign in with that address.
        </p>
      </Intro>
    );
  }

  return (
    <Intro role={view.role} email={view.email}>
      {!user.emailVerified && (
        <div className="space-y-2">
          <p className="text-sm text-ink">First, confirm this email address is yours.</p>
          <VerifyEmail email={view.email} />
        </div>
      )}
      {user.emailVerified && <AcceptInvitation token={token} />}
    </Intro>
  );
}

function Intro({ role, email, children }: { role: string; email: string; children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <div>
        <UsersRound className="mb-4 size-8 text-primary" />
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Join the MAXDRIVE team</h1>
        <p className="mt-2 text-neutral">
          You&apos;ve been invited to join as <span className="font-semibold text-ink">{role}</span>
          <span className="sr-only"> using {email}</span>.
        </p>
      </div>
      {children}
    </div>
  );
}

function Unavailable({ reason }: { reason: string }) {
  return (
    <div className="space-y-6">
      <div>
        <ShieldX className="mb-4 size-8 text-danger" />
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Invitation unavailable</h1>
        <p className="mt-2 text-neutral">{reason} Ask whoever invited you for a new link.</p>
      </div>
      <Button asChild variant="outline">
        <Link href="/">Go to the store</Link>
      </Button>
    </div>
  );
}

function InviteSkeleton() {
  return (
    <LoadingRegion label="Loading invitation" className="space-y-6">
      <div className="space-y-3">
        <TextSkeleton className="mb-4 size-8 rounded-md" />
        <TextSkeleton className="h-7 w-64" />
        <TextSkeleton className="w-56" />
      </div>
      <ButtonSkeleton size="lg" className="w-full" />
    </LoadingRegion>
  );
}
