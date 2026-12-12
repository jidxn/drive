"use client";

import { KeyRound, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { PasswordInput } from "@/shared/components/common/password-input";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { authClient } from "@/shared/lib/auth/client";

import { authErrorMessage } from "./auth-errors";
import { MIN_PASSWORD } from "./auth-form";

/**
 * Two-step password reset with an emailed one-time code (Neon Auth email OTP).
 * Codes work on Neon's shared email sender; reset *links* would need custom SMTP.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function requestCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await authClient.emailOtp.requestPasswordReset({ email: email.trim() });
      if (result.error) throw result.error;
      setStep("reset");
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await authClient.emailOtp.resetPassword({ email: email.trim(), otp: otp.trim(), password });
      if (result.error) throw result.error;
      setStep("done");
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (step === "done") {
    return (
      <div className="space-y-6">
        <Message variant="success">Your password has been changed. Sign in with your new password.</Message>
        <Button
          size="lg"
          className="w-full"
          onClick={() => router.push(`/sign-in?email=${encodeURIComponent(email.trim())}`)}
        >
          Go to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {step === "request" ? (
        <form onSubmit={requestCode} className="space-y-4">
          <FormField label="Email" htmlFor="email" required>
            <Input
              id="email"
              type="email"
              icon={Mail}
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>
          {error && (
            <Message variant="error" role="alert">
              {error}
            </Message>
          )}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Email me a reset code
          </Button>
        </form>
      ) : (
        <form onSubmit={resetPassword} className="space-y-4">
          <Message variant="info">
            If an account exists for <strong>{email.trim()}</strong>, we've emailed it a code. It can take a minute to
            arrive; check spam too.
          </Message>
          <FormField label="Reset code" htmlFor="otp" required>
            <Input
              id="otp"
              icon={KeyRound}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
          </FormField>
          <FormField label="New password" htmlFor="password" required hint={`At least ${MIN_PASSWORD} characters.`}>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              required
              minLength={MIN_PASSWORD}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>
          {error && (
            <Message variant="error" role="alert">
              {error}
            </Message>
          )}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Set new password
          </Button>
          <button
            type="button"
            onClick={() => requestCode()}
            disabled={busy}
            className="w-full text-center text-sm font-semibold text-primary hover:underline disabled:opacity-50"
          >
            Send a new code
          </button>
        </form>
      )}

      <p className="text-center text-sm text-neutral">
        Remembered it?{" "}
        <Link href="/sign-in" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
