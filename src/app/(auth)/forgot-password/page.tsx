import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/features/auth/client/reset-password-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight text-ink">Reset your password</h1>
      <p className="mt-2 mb-8 text-neutral">We'll email you a one-time code to set a new password.</p>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </>
  );
}
