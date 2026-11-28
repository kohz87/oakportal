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
  recipient: { id: string; status?: string },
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
  await writeEnvelopeEvent(tx, ctx, { envelopeId, action: "SENT", recipientId: recipient.id });
  return minted.token;
}
