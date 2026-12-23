import type { Ctx } from "@/lib/ctx/types";
import { mintRecipientToken } from "./mint-recipient-token";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Gives a signer a fresh link (the old one stops working) and marks them notified. Runs inside the caller's transaction.
// Returns the clear token, which the caller turns into a link and must not store.
export async function activateRecipient(
  tx: ScopedTx,
  ctx: Ctx,
  envelopeId: string,
  recipient: { id: string; status?: string; email?: string | null },
  // Set when a reminder or resend makes the link, so the trail can tell it from the invitation if that mail fails.
  mail?: "reminder" | "resend",
): Promise<string> {
  const minted = mintRecipientToken();
  await tx.esigningEnvelopeRecipient.update({
    where: { id: recipient.id },
    data: {
      accessTokenHash: minted.hash,
      accessTokenEncrypted: minted.encrypted,
      status: recipient.status === "VIEWED" ? "VIEWED" : "NOTIFIED",
      sessionVersion: { increment: 1 },
    },
  });
  // { shared: true }: staff pass the link on themselves, so the certificate must not say it was sent.
  const envelope = await tx.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { deliveryMethod: true } });
  // { mailDue: true }: the invitation goes out after the commit, and its outcome is an event of its own. Without that event no email is recorded.
  const mailDue = !mail && envelope?.deliveryMethod === "EMAIL" && Boolean(recipient.email);
  const metadata = { ...(mail ? { mail } : {}), ...(envelope?.deliveryMethod === "SHARE_LINK" ? { shared: true } : {}), ...(mailDue ? { mailDue } : {}) };
  await writeEnvelopeEvent(tx, ctx, { envelopeId, action: "SENT", recipientId: recipient.id, metadata: Object.keys(metadata).length > 0 ? metadata : undefined });
  return minted.token;
}
