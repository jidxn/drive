import Link from "next/link";
import { Suspense } from "react";

import { Logo } from "@/shared/components/app/logo";
import { ThemeToggle } from "@/shared/components/app/theme-toggle";
import { UserMenu } from "@/shared/components/app/user-menu";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { getCurrentUser, getStaffContext } from "@/shared/authz/session";

/**
 * Storefront header. Step 9 adds navigation, search and the cart.
 * The user area reads the session, so it streams in behind <Suspense>
 * while the rest of the header stays in the static shell.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="MAXDRIVE home">
          <Logo height={28} />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<Skeleton className="size-9 rounded-full" />}>
            <HeaderUser />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

async function HeaderUser() {
  const user = await getCurrentUser();
  if (user) {
    const staff = await getStaffContext();
    return <UserMenu user={{ name: user.name, email: user.email, photoUrl: user.photoUrl, isStaff: !!staff }} />;
  }
  return (
    <Button asChild size="sm">
      <Link href="/sign-in">Sign in</Link>
    </Button>
  );
}
