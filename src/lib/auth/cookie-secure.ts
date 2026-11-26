// Whether the session cookie is marked Secure, and which cookie name goes with it.
// COOKIE_SECURE=true or false wins; otherwise Secure is on only when APP_URL is https.

export const SESSION_COOKIE_NAME_SECURE = "__Host-op_session";
export const SESSION_COOKIE_NAME_PLAIN = "op_session";

export function isCookieSecure(): boolean {
  const flag = process.env.COOKIE_SECURE;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return (process.env.APP_URL ?? "").startsWith("https://");
}

export function sessionCookieName(): string {
  return isCookieSecure() ? SESSION_COOKIE_NAME_SECURE : SESSION_COOKIE_NAME_PLAIN;
}
