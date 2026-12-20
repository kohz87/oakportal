import { isCookieSecure } from "@/lib/auth/cookie-secure";
import { formDraftCookieName } from "./form-draft-cookie-name";

// The cookie that keeps the carry draft's token, readable only by the server and sent only to this form's pages. It is a session cookie
// (gone when the browser closes), so the next person on a shared computer does not find it. With no token it removes it.
export function buildFormDraftCookie(publicId: string, token: string | null): string {
  const parts = [formDraftCookieName(publicId) + "=" + (token ?? ""), "Path=/f/" + publicId, "HttpOnly", "SameSite=Lax", ...(token ? [] : ["Max-Age=0"])];
  if (isCookieSecure()) parts.push("Secure");
  return parts.join("; ");
}
