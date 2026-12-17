import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { checkAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { loadSigningSession, type SigningSessionView } from "@/server/esigning/public/load-signing-session";
import { checkPortalSessionValue } from "@/server/esigning/public/check-portal-session-value";
import type { SignNowMode } from "@/server/esigning/public/sign-now-mode";
import { loadActiveMemberEmail } from "@/lib/workspace/load-active-member-email";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import type { Ctx } from "@/lib/ctx/types";
import { accessCookieName } from "./access-cookie-name";
import { portalCookieName } from "./portal-cookie-name";
import { readCookie } from "./read-cookie";

export interface LinkContext {
  ctx: Ctx;
  envelopeId: string;
  recipientId: string;
  accessVerified: boolean;
  /** Set when this browser came through the staff hand-off for this recipient. */
  portal?: { userId: string; mode: SignNowMode } | null;
  session: SigningSessionView;
  now: Date;
}

// Resolves a signing token, reads the session, and works out whether this browser passed the one-time code or holds a
// staff hand-off session. The hand-off stands only while its user is active and still has the signer's email.
export async function loadLinkContext(token: string, cookieHeader: string | null): Promise<LinkContext | null> {
  const link = await resolveSigningToken(token);
  if (!link) return null;
  const now = new Date();
  const ctx = publicSigningCtx(link.workspaceId, "Signer", link.recipientId);
  const probe = await loadSigningSession(ctx, { recipientId: link.recipientId, accessVerified: false, now });
  const cookie = readCookie(cookieHeader, accessCookieName(link.recipientId));
  const handoff = checkPortalSessionValue(
    getEncryptionKey(),
    readCookie(cookieHeader, portalCookieName(link.recipientId)),
    link.recipientId,
    probe.recipient.sessionVersion,
    now.getTime(),
  );
  const staffEmail = handoff ? await loadActiveMemberEmail(link.workspaceId, handoff.userId) : null;
  const signerEmail = probe.recipient.email?.trim().toLowerCase() ?? "";
  const portal = handoff && staffEmail && signerEmail !== "" && staffEmail.trim().toLowerCase() === signerEmail ? handoff : null;
  const accessVerified =
    !probe.recipient.requiresAccessCode ||
    portal !== null ||
    checkAccessSessionValue(getEncryptionKey(), cookie, link.recipientId, probe.recipient.sessionVersion, now.getTime());
  const session = await loadSigningSession(ctx, { recipientId: link.recipientId, accessVerified, now });
  return { ctx, envelopeId: link.envelopeId, recipientId: link.recipientId, accessVerified, portal, session, now };
}
