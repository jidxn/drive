/**
 * Turns a Neon Auth (Better Auth) error into a message a customer understands.
 * The client either returns `{ error }` or throws an AuthHttpError whose `.error`
 * holds the raw `{ code, message, status }` body; handle both.
 */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Check them and try again.",
  INVALID_PASSWORD: "That password isn't right.",
  USER_ALREADY_EXISTS: "An account with that email already exists. Try signing in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "An account with that email already exists. Try signing in instead.",
  PASSWORD_TOO_SHORT: "Use at least 8 characters for your password.",
  PASSWORD_TOO_LONG: "That password is too long.",
  INVALID_EMAIL: "Enter a valid email address.",
  INVALID_OTP: "That code isn't right. Check the email and try again.",
  OTP_EXPIRED: "That code has expired. Request a new one.",
  TOO_MANY_ATTEMPTS: "Too many attempts. Request a new code.",
  EMAIL_NOT_VERIFIED: "Verify your email address first.",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "This account signs in with Google. Use “Continue with Google”.",
};

type AuthErrorLike = { code?: string; message?: string; status?: number };

function extract(err: unknown): AuthErrorLike {
  if (!err || typeof err !== "object") return {};
  const e = err as AuthErrorLike & { error?: AuthErrorLike };
  return e.error && typeof e.error === "object" ? { ...e, ...e.error } : e;
}

export function authErrorMessage(err: unknown): string {
  const { code, message, status } = extract(err);
  if (code && MESSAGES[code]) return MESSAGES[code];
  if (status === 429) return "Too many attempts. Wait a minute and try again.";
  if (err instanceof TypeError) return "Can't reach the server. Check your connection and try again.";
  return message || "Something went wrong. Please try again.";
}
