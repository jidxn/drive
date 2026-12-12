"use client";

import { Phone, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { FormField } from "@/shared/components/common/form-field";
import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";

import { updateProfile } from "../server/actions";

export function ProfileForm({ initial }: { initial: { name: string; phone: string } }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<
    { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> } | null
  >(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      const r = await updateProfile({ name, phone });
      if (r.success) {
        setResult({ ok: true });
        router.refresh();
      } else setResult({ ok: false, error: r.error, fieldErrors: r.fieldErrors });
    });
  }

  const fieldErrors = result && !result.ok ? result.fieldErrors : undefined;

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <FormField label="Full name" htmlFor="name" required error={fieldErrors?.name}>
        <Input
          id="name"
          icon={User}
          autoComplete="name"
          required
          maxLength={80}
          value={name}
          aria-invalid={!!fieldErrors?.name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <FormField label="Phone" htmlFor="phone" error={fieldErrors?.phone} hint="For order and booking updates.">
        <Input
          id="phone"
          type="tel"
          icon={Phone}
          autoComplete="tel"
          maxLength={20}
          value={phone}
          aria-invalid={!!fieldErrors?.phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </FormField>
      {result && (
        <Message
          variant={result.ok ? "success" : "error"}
          role={result.ok ? "status" : "alert"}
          className="sm:col-span-2"
        >
          {result.ok ? "Profile saved." : result.error}
        </Message>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" loading={pending}>
          Save profile
        </Button>
      </div>
    </form>
  );
}
