"use client";

import { KeyRound } from "lucide-react";
import { useState } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { PasswordInput } from "@/shared/components/common/password-input";
import { Button } from "@/shared/components/ui/button";
import { authClient } from "@/shared/lib/auth/client";

import { MIN_PASSWORD } from "./auth-form";
import { SESSIONS_CHANGED_EVENT } from "./sessions-panel";
import { useAuthAction } from "./use-auth-action";

export function ChangePasswordForm() {
  const { busy, notice, run } = useAuthAction();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      "password",
      () => authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true }),
      "Password changed. Other devices have been signed out.",
    );
    if (ok) {
      setCurrent("");
      setNext("");
      // Other sessions were revoked: tell the sessions section to reload.
      window.dispatchEvent(new Event(SESSIONS_CHANGED_EVENT));
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <FormField label="Current password" htmlFor="current-password" required>
        <PasswordInput
          id="current-password"
          autoComplete="current-password"
          required
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </FormField>
      <FormField label="New password" htmlFor="new-password" required hint={`At least ${MIN_PASSWORD} characters.`}>
        <PasswordInput
          id="new-password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
      </FormField>
      {notice && (
        <Message
          variant={notice.ok ? "success" : "error"}
          role={notice.ok ? "status" : "alert"}
          className="sm:col-span-2"
        >
          {notice.text}
        </Message>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" loading={busy === "password"} disabled={!!busy}>
          {busy !== "password" && <KeyRound />} Change password
        </Button>
      </div>
    </form>
  );
}
