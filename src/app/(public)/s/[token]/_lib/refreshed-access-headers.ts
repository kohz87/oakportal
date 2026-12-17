import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { ACCESS_SESSION_TTL_MS, makeAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { makePortalSessionValue } from "@/server/esigning/public/make-portal-session-value";
import { accessCookieHeader } from "./access-cookie-header";
import { portalCookieHeader } from "./portal-cookie-header";
import type { LinkContext } from "./load-link-context";

// A verified request on a code-protected link gets a fresh 30-minute cookie, so a signer who reads for a long time or
// retries a failed attempt is not sent back for a new code. Without a verified code there is nothing to extend.
export function refreshedAccessHeaders(token: string, link: LinkContext): Record<string, string> {
  // A staff hand-off session extends only its own cookie: a staff sign-in never becomes a code session.
  if (link.portal) {
    const portalValue = makePortalSessionValue(
      getEncryptionKey(),
      { recipientId: link.recipientId, sessionVersion: link.session.recipient.sessionVersion, ...link.portal },
      link.now.getTime(),
    );
    return { "Set-Cookie": portalCookieHeader(token, link.recipientId, portalValue, Math.floor(ACCESS_SESSION_TTL_MS / 1000)) };
  }
  if (!link.accessVerified || !link.session.recipient.requiresAccessCode) return {};
  const value = makeAccessSessionValue(getEncryptionKey(), link.recipientId, link.session.recipient.sessionVersion, link.now.getTime());
  return { "Set-Cookie": accessCookieHeader(token, link.recipientId, value, Math.floor(ACCESS_SESSION_TTL_MS / 1000)) };
}
