import { redirect } from "next/navigation";

import { getCurrentUser, getStaffContext } from "@/shared/authz/session";
import { safeRedirect } from "@/shared/lib/safe-redirect";

/**
 * On sign-in / sign-up pages: a signed-in visitor goes straight to `?next=`.
 * Renders nothing. Must sit inside <Suspense> (it reads cookies and searchParams).
 */
export async function RedirectIfSignedIn({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.ReactNode> {
  const [{ next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (!user) return null;
  if (typeof next === "string" && next) redirect(safeRedirect(next));
  const staff = await getStaffContext();
  redirect(staff ? "/admin" : "/account");
}
