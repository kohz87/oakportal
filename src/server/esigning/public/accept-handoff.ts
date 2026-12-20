import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { getScopedDb } from "@/lib/db/scoped";
import { loadActiveMemberEmail } from "@/lib/workspace/load-active-member-email";
import { checkHandoff } from "./check-handoff";
import { loadSigningSession } from "./load-signing-session";
import { signerCtx } from "./signer-ctx";
import { writeSigningEvent } from "./write-signing-event";
import type { SignNowMode } from "./sign-now-mode";

// Accepts a staff hand-off once. The MAC, the expiry, the signed-in person's account (still active, same email as the signer
// row) and the page state are all checked here again. Accepting bumps the recipient's session version in the same write, so
// the link cannot be used twice, and any later change to the envelope cancels it. Returns the new version, or null.
export async function acceptHandoff(
  ctx: Ctx,
  input: {
    envelopeId: string;
    recipientId: string;
    query: { u: string; x: string; m: string; s: string };
    ip: string | null;
    userAgent: string | null;
    now: Date;
  },
): Promise<{ userId: string; mode: SignNowMode; sessionVersion: number } | null> {
  const session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: true, now: input.now });
  if (session.state !== "consent" && session.state !== "sign") return null;
  const version = session.recipient.sessionVersion;
  const handoff = checkHandoff(getEncryptionKey(), input.query, { id: input.recipientId, sessionVersion: version }, input.now.getTime());
  if (!handoff) return null;
  const email = await loadActiveMemberEmail(ctx.workspaceId, handoff.userId);
  const signerEmail = session.recipient.email?.trim().toLowerCase() ?? "";
  if (!email || signerEmail === "" || email.trim().toLowerCase() !== signerEmail) return null;
  const sctx = signerCtx(ctx, session.recipient.name);
  const accepted = await getScopedDb(ctx).$transaction(async (tx) => {
    const bumped = await tx.esigningEnvelopeRecipient.updateMany({
      where: { id: input.recipientId, workspaceId: ctx.workspaceId, sessionVersion: version },
      data: { sessionVersion: { increment: 1 } },
    });
    if (bumped.count !== 1) return false;
    await writeSigningEvent(tx, ctx, {
      envelopeId: input.envelopeId,
      recipientId: input.recipientId,
      action: "VIEWED",
      ip: input.ip,
      userAgent: input.userAgent,
      metadata: { access: "oakportal", portalUserId: handoff.userId },
    });
    await writeAudit(tx, sctx, {
      action: "ESIGNING_SIGN_NOW_OPENED",
      resource: "esigning",
      resourceId: input.envelopeId,
      summary: "Signing page opened from Oakportal by the signer",
    });
    return true;
  });
  return accepted ? { userId: handoff.userId, mode: handoff.mode, sessionVersion: version + 1 } : null;
}
