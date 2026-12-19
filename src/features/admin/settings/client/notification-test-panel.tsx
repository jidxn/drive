"use client";

import { Mail, MessageCircle } from "lucide-react";
import { useState, useTransition } from "react";

import { Message } from "@/shared/components/common/message";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";

import { sendTestEmailAction, sendTestWhatsAppAction } from "../server/test-notifications";

export function NotificationTestPanel({
  emailConfigured,
  whatsappConfigured,
  defaultEmail,
  defaultPhone,
}: {
  emailConfigured: boolean;
  whatsappConfigured: boolean;
  defaultEmail: string;
  defaultPhone: string;
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [phone, setPhone] = useState(defaultPhone);
  const [result, setResult] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleTestEmail(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      const res = await sendTestEmailAction(email);
      setResult(
        res.ok ? { kind: "success", text: `Test email sent to ${email}.` } : { kind: "error", text: res.error },
      );
    });
  }

  function handleTestWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      const res = await sendTestWhatsAppAction(phone);
      setResult(
        res.ok
          ? { kind: "success", text: `Test WhatsApp message sent to ${phone}.` }
          : { kind: "error", text: res.error },
      );
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Provider status & test delivery</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {result && <Message variant={result.kind}>{result.text}</Message>}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Mail className="size-4 text-neutral" /> Resend Email
            </span>
            <Badge variant={emailConfigured ? "success" : "secondary"}>
              {emailConfigured ? "Configured" : "Set RESEND_API_KEY"}
            </Badge>
          </div>
          <form onSubmit={handleTestEmail} className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={!emailConfigured}
            />
            <Button type="submit" variant="outline" disabled={!emailConfigured || !email} loading={isPending}>
              Send test email
            </Button>
          </form>
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-ink">
              <MessageCircle className="size-4 text-neutral" /> WhatsApp Cloud API
            </span>
            <Badge variant={whatsappConfigured ? "success" : "secondary"}>
              {whatsappConfigured ? "Configured" : "Set WHATSAPP_* env vars"}
            </Badge>
          </div>
          <form onSubmit={handleTestWhatsApp} className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+233 24 000 0000"
              disabled={!whatsappConfigured}
            />
            <Button type="submit" variant="outline" disabled={!whatsappConfigured || !phone} loading={isPending}>
              Send test WhatsApp
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
