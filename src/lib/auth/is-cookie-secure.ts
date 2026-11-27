import { secureFromEnv } from "@/lib/http/secure-from-env";

// Secure flag for the session and form-view cookies; the HSTS header (next.config.ts) follows the same rule.
export function isCookieSecure(): boolean {
  return secureFromEnv(process.env);
}
