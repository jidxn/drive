"use client";

import { Check, Copy, Mail, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { NativeSelect } from "@/shared/components/ui/native-select";
import type { RoleName } from "@/shared/authz/permissions";

import { changeStaffRole, createInvitation, removeStaff, revokeInvitation } from "../server/actions";

type RoleOption = { name: RoleName; description: string };

export function InviteForm({ roles }: { roles: RoleOption[] }) {
  const [email, setEmail] = useState("");
  const [roleName, setRoleName] = useState<RoleName>(roles.find((r) => r.name === "Viewer")?.name ?? roles[0].name);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ inviteUrl: string; email: string; role: string } | null>(null);
  const [copied, setCopied] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createInvitation({ email, roleName });
      if (!res.success) return setError(res.error);
      setCreated(res.data);
      setCopied(false);
      setEmail("");
    });
  }

  async function copy() {
    if (!created) return;
    await navigator.clipboard.writeText(created.inviteUrl);
    setCopied(true);
  }

  const selected = roles.find((r) => r.name === roleName);

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-[1fr_12rem_auto] sm:items-start">
        <FormField label="Email" htmlFor="invite-email" required>
          <Input
            id="invite-email"
            type="email"
            icon={Mail}
            autoComplete="off"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </FormField>
        <FormField label="Role" htmlFor="invite-role" required>
          <NativeSelect id="invite-role" value={roleName} onChange={(e) => setRoleName(e.target.value as RoleName)}>
            {roles.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <Button type="submit" className="sm:mt-7" loading={pending} disabled={pending}>
          Create invite
        </Button>
      </form>
      {selected && <p className="text-sm text-neutral">{selected.description}</p>}

      {error && (
        <Message variant="error" role="alert">
          {error}
        </Message>
      )}

      {created && (
        <div className="space-y-3 rounded-md border border-border bg-surface-2/60 p-4" role="status">
          <p className="text-sm text-ink">
            Invitation for <span className="font-semibold">{created.email}</span> as {created.role}. Send them this
            link. It works once, for 7 days, and is only shown now.
          </p>
          <div className="flex gap-2">
            <Input readOnly value={created.inviteUrl} aria-label="Invitation link" onFocus={(e) => e.target.select()} />
            <Button type="button" variant="outline" onClick={copy} className="h-11">
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function MemberControls({
  staffId,
  label,
  role,
  roles,
  editable,
}: {
  staffId: string;
  label: string;
  role: RoleName;
  roles: RoleName[];
  /** False for yourself and for Owners when you aren't one. */
  editable: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  function onRole(next: string) {
    setError(null);
    startTransition(async () => {
      const res = await changeStaffRole({ staffId, roleName: next });
      if (!res.success) setError(res.error);
    });
  }

  function onRemove() {
    setError(null);
    startTransition(async () => {
      const res = await removeStaff(staffId);
      if (!res.success) setError(res.error);
      setConfirming(false);
    });
  }

  if (!editable) return <span className="text-sm font-medium text-ink">{role}</span>;

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center gap-2">
        <NativeSelect
          size="sm"
          wrapperClassName="w-36"
          value={role}
          onChange={(e) => onRole(e.target.value)}
          disabled={pending}
          aria-label={`Role for ${label}`}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </NativeSelect>
        {confirming ? (
          <>
            <Button size="sm" variant="destructive" onClick={onRemove} loading={pending} disabled={pending}>
              Remove
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
              Cancel
            </Button>
          </>
        ) : (
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            onClick={() => setConfirming(true)}
            disabled={pending}
            aria-label={`Remove ${label} from the team`}
          >
            <Trash2 />
          </Button>
        )}
      </div>
      {error && (
        <Message variant="error" role="alert">
          {error}
        </Message>
      )}
    </div>
  );
}

export function RevokeInvitationButton({ invitationId, email }: { invitationId: string; email: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1.5">
      <Button
        size="sm"
        variant="outline"
        loading={pending}
        disabled={pending}
        aria-label={`Revoke the invitation for ${email}`}
        onClick={() =>
          startTransition(async () => {
            const res = await revokeInvitation(invitationId);
            if (!res.success) setError(res.error);
          })
        }
      >
        Revoke
      </Button>
      {error && (
        <Message variant="error" role="alert">
          {error}
        </Message>
      )}
    </div>
  );
}
