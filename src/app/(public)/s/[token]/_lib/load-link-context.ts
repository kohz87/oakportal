import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { checkAccessSessionValue } from "@/server/esigning/public/access-session-cookie";
import { loadSigningSession, type SigningSessionView } from "@/server/esigning/public/load-signing-session";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import type { Ctx } from "@/lib/ctx/types";
import { accessCookieName } from "./access-cookie-name";
import { readCookie } from "./read-cookie";

export interface LinkContext {
  ctx: Ctx;
  envelopeId: string;
  recipientId: string;
  accessVerified: boolean;
  session: SigningSessionView;
  now: Date;
}

// Resolves a signing token, reads the session, and works out whether this browser passed the one-time code.
export async function loadLinkContext(token: string, cookieHeader: string | null): Promise<LinkContext | null> {
  const link = await resolveSigningToken(token);
  if (!link) return null;
  const now = new Date();
  const ctx = publicSigningCtx(link.workspaceId, "Signer", link.recipientId);
  const probe = await loadSigningSession(ctx, { recipientId: link.recipientId, accessVerified: false, now });
  const cookie = readCookie(cookieHeader, accessCookieName(link.recipientId));
  const accessVerified =
    !probe.recipient.requiresAccessCode ||
    checkAccessSessionValue(getEncryptionKey(), cookie, link.recipientId, probe.recipient.sessionVersion, now.getTime());
  const session = await loadSigningSession(ctx, { recipientId: link.recipientId, accessVerified, now });
  return { ctx, envelopeId: link.envelopeId, recipientId: link.recipientId, accessVerified, session, now };
}
