"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Message } from "@/shared/components/common/message";
import { Button } from "@/shared/components/ui/button";

import { acceptInvitation } from "../server/actions";

/** Joining is an explicit click (a POST), never a side effect of opening the link. */
export function AcceptInvitation({ token }: { token: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      <Button
        size="lg"
        className="w-full"
        loading={pending}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const res = await acceptInvitation(token);
            if (!res.success) return setError(res.error);
            router.push("/admin");
          })
        }
      >
        Join the team
      </Button>
      {error && (
        <Message variant="error" role="alert">
          {error}
        </Message>
      )}
    </div>
  );
}
