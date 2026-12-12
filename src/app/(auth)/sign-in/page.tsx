import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthForm } from "@/features/auth/client/auth-form";
import { RedirectIfSignedIn } from "@/features/auth/server/redirect-if-signed-in";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Welcome back</h1>
      <p className="mt-2 mb-8 text-neutral">Sign in to track orders, manage your garage and check out faster.</p>
      <Suspense>
        <RedirectIfSignedIn searchParams={searchParams} />
        <AuthForm mode="sign-in" />
      </Suspense>
    </>
  );
}
