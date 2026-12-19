import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getCurrentUser, getStaffContext } from "@/shared/authz/session";
import { safeRedirect } from "@/shared/lib/safe-redirect";

/**
 * Landing page after social sign-in. src/proxy.ts has already exchanged Neon's
 * one-time verifier for the session cookie; this page makes sure the app_user
 * row exists and forwards to a safe `?next=`.
 *
 * Cache Components: request-time data (searchParams, cookies) must be read
 * inside a <Suspense> boundary, hence the child component.
 */
export default function AuthCallbackPage({ searchParams }: PageProps<"/auth/callback">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-neutral">Signing you in…</p>}>
      <Forward searchParams={searchParams} />
    </Suspense>
  );
}

async function Forward({
  searchParams,
}: {
  searchParams: PageProps<"/auth/callback">["searchParams"];
}): Promise<React.ReactNode> {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?error=oauth");
  if (typeof next === "string" && next) redirect(safeRedirect(next));
  const staff = await getStaffContext();
  redirect(staff ? "/admin" : "/account");
}
