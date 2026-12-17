import { isCookieSecure } from "@/lib/auth/is-cookie-secure";
import { portalCookieName } from "./portal-cookie-name";

// The Set-Cookie header for the hand-off cookie, scoped to the signing link's path. SameSite is Lax, not Strict: the cookie
// must still be sent on the top-level GET that follows the hand-off redirect.
export function portalCookieHeader(token: string, recipientId: string, value: string, maxAgeSeconds: number): string {
  const parts = [
    portalCookieName(recipientId) + "=" + value,
    "Path=/s/" + encodeURIComponent(token),
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=" + maxAgeSeconds,
  ];
  if (isCookieSecure()) parts.push("Secure");
  return parts.join("; ");
}
