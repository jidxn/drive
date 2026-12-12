"use client";

import { BadgeCheck, KeyRound, MailWarning } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { authClient } from "@/shared/lib/auth/client";

import { authErrorMessage } from "./auth-errors";

const RESEND_SECONDS = 30;

/**
 * Email line for an unverified account, with a "Verify email" button that
 * sends a one-time code (Neon Auth email OTP; works on the shared sender) and
 * then confirms it.
 */
export function VerifyEmail({ email }: { email: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "code" | "done">("idle");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode() {
    setError(null);
    setBusy("send");
    try {
      const result = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
      if (result.error) throw result.error;
      setStep("code");
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("verify");
    try {
      const result = await authClient.emailOtp.verifyEmail({ email, otp: otp.trim() });
      if (result.error) throw result.error;
      // The server trusts a signed session cookie for up to a minute; a fresh read
      // replaces it, so the refreshed page shows "verified" straight away.
      await fetch("/api/auth/get-session?disableCookieCache=true", { cache: "no-store" }).catch(() => undefined);
      setStep("done");
      router.refresh();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  if (step === "done") {
    return (
      <p className="flex flex-wrap items-center gap-2 text-sm" role="status">
        <BadgeCheck className="size-5 text-success" />
        <span className="font-semibold text-ink">{email}</span>
        <span className="text-neutral">· verified</span>
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
        <MailWarning className="size-5 text-warning" />
        <span className="font-semibold text-ink">{email}</span>
        <span className="text-neutral">· not verified yet</span>
        {step === "idle" && (
          <Button size="sm" variant="outline" className="ml-auto" onClick={sendCode} loading={busy === "send"}>
            Verify email
          </Button>
        )}
      </div>

      {step === "code" && (
        <form
          onSubmit={verify}
          className="space-y-3 rounded-md border border-border bg-surface-2/60 p-4"
          aria-label="Verify your email"
        >
          <p className="text-sm text-neutral">
            We've sent a code to <span className="font-semibold text-ink">{email}</span>. It can take a minute to
            arrive; check spam too.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              aria-label="Verification code"
              placeholder="Enter the code"
              icon={KeyRound}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              autoFocus
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="sm:max-w-56"
            />
            <Button type="submit" loading={busy === "verify"} disabled={!!busy}>
              Confirm
            </Button>
          </div>
          <button
            type="button"
            onClick={sendCode}
            disabled={!!busy || cooldown > 0}
            className="text-sm font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-neutral disabled:no-underline"
          >
            {cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
          </button>
        </form>
      )}

      {error && (
        <Message variant="error" role="alert">
          {error}
        </Message>
      )}
    </div>
  );
}
