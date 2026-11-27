import { isCookieSecure } from "@/lib/auth/cookie-secure";
import { formViewCookieName } from "./form-view-cookie-name";

// A session cookie (no expiry: it ends with the browser session), readable only by the server and sent only to this form's pages.
export function buildFormViewCookie(publicId: string): string {
  const parts = [formViewCookieName(publicId) + "=1", "Path=/f/" + publicId, "HttpOnly", "SameSite=Lax"];
  if (isCookieSecure()) parts.push("Secure");
  return parts.join("; ");
}
