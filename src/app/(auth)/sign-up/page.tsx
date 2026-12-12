import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthForm } from "@/features/auth/client/auth-form";
import { RedirectIfSignedIn } from "@/features/auth/server/redirect-if-signed-in";

export const metadata: Metadata = { title: "Create an account" };

export default function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Create your account</h1>
      <p className="mt-2 mb-8 text-neutral">Order parts, save your vehicles and book services, all in one place.</p>
      <Suspense>
        <RedirectIfSignedIn searchParams={searchParams} />
        <AuthForm mode="sign-up" />
      </Suspense>
    </>
  );
}
