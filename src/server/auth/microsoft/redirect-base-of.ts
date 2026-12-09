import { trustedRedirectBase } from "@/lib/http/trusted-redirect-base";
import { isHttpsOrLoopback } from "@/server/connectors/is-https-or-loopback";

// The address Microsoft sends the person back to (origin only), or null when sign-in cannot run from this request.
// It is built as the rest of the app builds redirects (trustedRedirectBase: the request's host only when it is a host this install
// serves, otherwise APP_URL), and x-forwarded-host counts only when TRUST_PROXY=true. x-forwarded-proto is never read: the scheme
// comes from APP_URL. Null when: the host is not one this install serves (the flow cookie would be set on another host than the
// one Microsoft returns to), or the address is neither https nor localhost / 127.0.0.1 (Microsoft refuses other http return
// addresses: https://learn.microsoft.com/en-us/entra/identity-platform/reply-url).
export function redirectBaseOf(headers: Headers, env: Record<string, string | undefined> = process.env): string | null {
  const forwarded = env.TRUST_PROXY === "true" ? headers.get("x-forwarded-host")?.split(",")[0] : null;
  const host = (forwarded ?? headers.get("host"))?.trim().toLowerCase() ?? "";
  const base = trustedRedirectBase(host, env);
  if (!base || new URL(base).host !== host || !isHttpsOrLoopback(base)) return null;
  return base;
}
