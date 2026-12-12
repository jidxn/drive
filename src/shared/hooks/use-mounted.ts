"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** true on the client after hydration, false during SSR, without a setState-in-effect. */
export function useMounted(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
