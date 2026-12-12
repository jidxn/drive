"use client";

import { LogOut, Monitor, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Message } from "@/shared/components/common/message";
import { Badge } from "@/shared/components/ui/badge";
import {
  BadgeSkeleton,
  ButtonSkeleton,
  IconSkeleton,
  LoadingRegion,
  TextSkeleton,
} from "@/shared/components/common/skeletons";
import { Button } from "@/shared/components/ui/button";
import { authClient } from "@/shared/lib/auth/client";

import { useAuthAction } from "./use-auth-action";

/** Fired (on window) when something else changes the session list, e.g. a password change. */
export const SESSIONS_CHANGED_EVENT = "maxdrive:sessions-changed";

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
 * server's signed-cookie cache.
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

/**
 * Same shape as the loaded list: device rows (icon, name, "This device" badge on
 * the first, date, a small Sign out button on the others), then the two buttons.
 */
function SessionsSkeleton() {
  return (
    <LoadingRegion label="Loading your devices" className="space-y-4">
      <div className="divide-y divide-border rounded-lg border border-border">
        {[true, false].map((current) => (
          <div key={String(current)} className="flex items-center justify-between gap-3 p-3">
            <div className="flex min-w-0 items-center gap-3">
              <IconSkeleton />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <TextSkeleton className="w-32" />
                  {current && <BadgeSkeleton />}
                </div>
                <TextSkeleton className="h-3 w-44" />
              </div>
            </div>
            {!current && <ButtonSkeleton size="sm" />}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <ButtonSkeleton className="w-48" />
        <ButtonSkeleton className="w-48" />
      </div>
    </LoadingRegion>
  );
}

export function SessionsPanel() {
  const router = useRouter();
  const { busy, notice, run } = useAuthAction();
  const [sessions, setSessions] = useState<SessionRow[] | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const applySessions = useCallback((data: { list: SessionRow[]; currentId: string | null }) => {
    setSessions(data.list);
    setCurrentId(data.currentId);
  }, []);

  const loadSessions = useCallback(async () => applySessions(await fetchSessions()), [applySessions]);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetchSessions()
        .then((data) => !cancelled && applySessions(data))
        .catch(() => !cancelled && applySessions({ list: [], currentId: null }));
    load();
    window.addEventListener(SESSIONS_CHANGED_EVENT, load);
    return () => {
      cancelled = true;
      window.removeEventListener(SESSIONS_CHANGED_EVENT, load);
    };
  }, [applySessions]);

  if (sessions === null) return <SessionsSkeleton />;

  return (
    <div className="space-y-4">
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

      {notice && (
        <Message variant={notice.ok ? "success" : "error"} role={notice.ok ? "status" : "alert"}>
          {notice.text}
        </Message>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          loading={busy === "others"}
          disabled={!!busy || sessions.length < 2}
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
    </div>
  );
}
