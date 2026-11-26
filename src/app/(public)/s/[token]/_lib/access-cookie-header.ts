import { isCookieSecure } from "@/lib/auth/is-cookie-secure";
import { accessCookieName } from "./access-cookie-name";

// The Set-Cookie header for that cookie, scoped to the signing link's path.
export function accessCookieHeader(token: string, recipientId: string, value: string, maxAgeSeconds: number): string {
  const parts = [
    accessCookieName(recipientId) + "=" + value,
    "Path=/s/" + encodeURIComponent(token),
    "HttpOnly",
    "SameSite=Lax",
    "Max-Age=" + maxAgeSeconds,
  ];
  if (isCookieSecure()) parts.push("Secure");
  return parts.join("; ");
}
