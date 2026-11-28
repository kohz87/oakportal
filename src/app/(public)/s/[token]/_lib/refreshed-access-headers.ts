import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { ACCESS_SESSION_TTL_MS, makeAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { accessCookieHeader } from "./access-cookie-header";
import type { LinkContext } from "./load-link-context";

// A verified request on a code-protected link gets a fresh 30-minute cookie, so a signer who reads for a long time or
// retries a failed attempt is not sent back for a new code. Without a verified code there is nothing to extend.
export function refreshedAccessHeaders(token: string, link: LinkContext): Record<string, string> {
  if (!link.accessVerified || !link.session.recipient.requiresAccessCode) return {};
  const value = makeAccessSessionValue(getEncryptionKey(), link.recipientId, link.session.recipient.sessionVersion, link.now.getTime());
  return { "Set-Cookie": accessCookieHeader(token, link.recipientId, value, Math.floor(ACCESS_SESSION_TTL_MS / 1000)) };
}
