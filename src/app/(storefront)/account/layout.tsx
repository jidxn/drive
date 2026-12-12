import type { Metadata } from "next";
import { Suspense } from "react";

import { AccountNav } from "@/features/auth/client/account-nav";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { requireUserPage } from "@/shared/authz/session";

export const metadata: Metadata = {
  title: { default: "My account", template: "%s · My account" },
  robots: { index: false },
};

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div className="space-y-2">
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-5 w-64" />
          </div>
        }
      >
        <Greeting />
      </Suspense>
      <div className="mt-8 flex flex-col gap-8 lg:flex-row">
        <AccountNav />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

async function Greeting() {
  // Server-side check: the proxy only saw that a cookie exists.
  const user = await requireUserPage("/account");
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        Hi{user.name ? `, ${user.name.split(" ")[0]}` : ""}
      </h1>
      <p className="mt-1 text-neutral">{user.email}</p>
    </>
  );
}
