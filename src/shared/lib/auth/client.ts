"use client";

import { createAuthClient } from "@neon/auth/next";

/**
 * Browser auth client. It talks to our same-origin proxy at /api/auth, never to
 * Neon directly, so it takes no options.
 */
export const authClient = createAuthClient();
