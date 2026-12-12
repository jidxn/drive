"use client";

import { useState } from "react";

import { authErrorMessage } from "./auth-errors";

export type Notice = { ok: boolean; text: string };

/**
 * Runs one Neon Auth call at a time and tracks which one is busy plus a
 * success/error notice. `run` resolves to true on success.
 */
export function useAuthAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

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

  return { busy, notice, run };
}
