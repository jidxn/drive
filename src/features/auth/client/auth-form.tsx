"use client";

import { Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { PasswordInput } from "@/shared/components/common/password-input";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { authClient } from "@/shared/lib/auth/client";
import { safeRedirect } from "@/shared/lib/safe-redirect";

import { getPostLoginPath } from "../server/actions";
import { authErrorMessage } from "./auth-errors";

type Mode = "sign-in" | "sign-up";

export const MIN_PASSWORD = 8;

/** Monochrome Google "G" (uses currentColor, so it follows the theme tokens). */
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden fill="currentColor">
      <path d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
    </svg>
  );
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next");
  const next = safeRedirect(rawNext);
  const nextQs = rawNext ? `?next=${encodeURIComponent(next)}` : "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState<string | null>(
    params.get("error") === "oauth" ? "Google sign-in didn't complete. Please try again." : null,
  );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("email");
    try {
      const trimmedEmail = email.trim();
      const result =
        mode === "sign-up"
          ? await authClient.signUp.email({
              email: trimmedEmail,
              password,
              // Better Auth requires a name; fall back to the email's local part.
              name: name.trim() || trimmedEmail.split("@")[0],
            })
          : await authClient.signIn.email({ email: trimmedEmail, password });
      if (result.error) throw result.error;
      const dest = await getPostLoginPath(rawNext);
      router.replace(dest);
      router.refresh();
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(null);
    }
  }

  async function onGoogle() {
    setError(null);
    setBusy("google");
    try {
      // Comes back through /auth/callback, where src/proxy.ts finishes the sign-in.
      const callbackURL = rawNext
        ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
        : `${window.location.origin}/auth/callback`;
      const result = await authClient.signIn.social({ provider: "google", callbackURL });
      if (result?.error) throw result.error;
    } catch (err) {
      setError(authErrorMessage(err));
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={onGoogle}
        loading={busy === "google"}
        disabled={!!busy}
      >
        {busy !== "google" && <GoogleIcon />} Continue with Google
      </Button>

      <div className="flex items-center gap-3 text-xs font-medium tracking-wide text-neutral uppercase">
        <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
        {mode === "sign-up" && (
          <FormField label="Full name" htmlFor="name">
            <Input id="name" icon={User} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
        )}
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
        <FormField
          label="Password"
          htmlFor="password"
          required
          hint={mode === "sign-up" ? `At least ${MIN_PASSWORD} characters.` : undefined}
        >
          <PasswordInput
            id="password"
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            required
            minLength={mode === "sign-up" ? MIN_PASSWORD : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        {mode === "sign-in" && (
          <div className="flex justify-end">
            <Link
              href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        )}

        {error && (
          <Message variant="error" role="alert">
            {error}
          </Message>
        )}

        <Button type="submit" size="lg" className="w-full" loading={busy === "email"} disabled={!!busy}>
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="text-center text-sm text-neutral">
        {mode === "sign-in" ? (
          <>
            New to MAXDRIVE?{" "}
            <Link href={`/sign-up${nextQs}`} className="font-semibold text-primary hover:underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={`/sign-in${nextQs}`} className="font-semibold text-primary hover:underline">
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
