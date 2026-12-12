import { auth } from "@/shared/lib/auth/server";

// Same-origin proxy to Neon Auth: sign-up, sign-in, sign-out, get-session, …
export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
