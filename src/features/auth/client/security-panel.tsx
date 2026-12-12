"use client";

import { KeyRound, LogOut, Monitor, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { PasswordInput } from "@/shared/components/common/password-input";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { authClient } from "@/shared/lib/auth/client";

import { authErrorMessage } from "./auth-errors";
import { MIN_PASSWORD } from "./auth-form";

type SessionRow = { id: string; token: string; userAgent?: string | null; createdAt: Date | string };

function describeDevice(ua?: string | null) {
  if (!ua) return { label: "Unknown device", mobile: false };
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Mac OS/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return { label: os ? `${browser} on ${os}` : browser, mobile };
}

/**
 * The current session id, read straight from our auth route. Two SDK quirks make
 * authClient.getSession() unusable here: it serves an in-memory cached session
 * (stale right after a password change, which rotates the session), and it
 * replaces session.token with a JWT. `disableCookieCache` also skips the
 * server's 5-minute signed-cookie cache.
 */
async function fetchCurrentSessionId(): Promise<string | null> {
  const res = await fetch("/api/auth/get-session?disableCookieCache=true", { cache: "no-store" });
  if (!res.ok) return null;
  const body = (await res.json()) as { session?: { id?: string } } | null;
  return body?.session?.id ?? null;
}

async function fetchSessions(): Promise<{ list: SessionRow[]; currentId: string | null }> {
  const [list, currentId] = await Promise.all([authClient.listSessions(), fetchCurrentSessionId()]);
  return { list: (list.data as SessionRow[] | null) ?? [], currentId };
}

export function SecurityPanel({ hasPassword }: { hasPassword: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Change password
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  // Sessions
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const applySessions = useCallback((data: { list: SessionRow[]; currentId: string | null }) => {
    setSessions(data.list);
    setCurrentId(data.currentId);
  }, []);

  const loadSessions = useCallback(async () => applySessions(await fetchSessions()), [applySessions]);

  useEffect(() => {
    let cancelled = false;
    fetchSessions()
      .then((data) => !cancelled && applySessions(data))
      .catch(() => !cancelled && applySessions({ list: [], currentId: null }));
    return () => {
      cancelled = true;
    };
  }, [applySessions]);

  async function run(key: string, fn: () => Promise<{ error?: unknown } | void>, success: string) {
    setBusy(key);
    setNotice(null);
    try {
      const result = await fn();
      if (result && result.error) throw result.error;
      setNotice({ ok: true, text: success });
      return true;
    } catch (err) {
      setNotice({ ok: false, text: authErrorMessage(err) });
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(
      "password",
      () => authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true }),
      "Password changed. Other devices have been signed out.",
    );
    if (ok) {
      setCurrent("");
      setNext("");
      await loadSessions();
    }
  }

  return (
    <div className="space-y-6">
      {notice && (
        <Message variant={notice.ok ? "success" : "error"} role={notice.ok ? "status" : "alert"}>
          {notice.text}
        </Message>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Password</CardTitle>
          <CardDescription>
            {hasPassword
              ? "Changing your password signs you out on every other device."
              : "You sign in with Google. To add a password, use “Forgot password?” on the sign-in page."}
          </CardDescription>
        </CardHeader>
        {hasPassword && (
          <CardContent>
            <form onSubmit={onChangePassword} className="grid gap-4 sm:grid-cols-2">
              <FormField label="Current password" htmlFor="current-password" required>
                <PasswordInput
                  id="current-password"
                  autoComplete="current-password"
                  required
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                />
              </FormField>
              <FormField
                label="New password"
                htmlFor="new-password"
                required
                hint={`At least ${MIN_PASSWORD} characters.`}
              >
                <PasswordInput
                  id="new-password"
                  autoComplete="new-password"
                  required
                  minLength={MIN_PASSWORD}
                  value={next}
                  onChange={(e) => setNext(e.target.value)}
                />
              </FormField>
              <div className="sm:col-span-2">
                <Button type="submit" loading={busy === "password"} disabled={!!busy}>
                  {busy !== "password" && <KeyRound />} Change password
                </Button>
              </div>
            </form>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Where you're signed in</CardTitle>
          <CardDescription>Sign out anywhere you don't recognise.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sessions === null ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {sessions.map((s) => {
                const device = describeDevice(s.userAgent);
                const isCurrent = s.id === currentId;
                const Icon = device.mobile ? Smartphone : Monitor;
                return (
                  <li key={s.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon className="size-5 shrink-0 text-neutral" />
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 truncate text-sm font-medium text-ink">
                          {device.label} {isCurrent && <Badge variant="success">This device</Badge>}
                        </p>
                        <p className="text-xs text-neutral">
                          Signed in{" "}
                          {new Date(s.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                      </div>
                    </div>
                    {!isCurrent && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={busy === s.id}
                        disabled={!!busy}
                        onClick={async () => {
                          if (await run(s.id, () => authClient.revokeSession({ token: s.token }), "Device signed out."))
                            await loadSessions();
                        }}
                      >
                        Sign out
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              loading={busy === "others"}
              disabled={!!busy || (sessions?.length ?? 0) < 2}
              onClick={async () => {
                if (await run("others", () => authClient.revokeOtherSessions(), "Signed out of all other devices."))
                  await loadSessions();
              }}
            >
              Sign out other devices
            </Button>
            <Button
              variant="destructive"
              loading={busy === "all"}
              disabled={!!busy}
              onClick={async () => {
                if (await run("all", () => authClient.revokeSessions(), "Signed out everywhere.")) {
                  // revokeSessions leaves this browser's cookies (and the SDK's cached
                  // session) in place, so sign out here too to clear them now.
                  await authClient.signOut().catch(() => undefined);
                  router.push("/sign-in");
                  router.refresh();
                }
              }}
            >
              {busy !== "all" && <LogOut />} Sign out everywhere
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
