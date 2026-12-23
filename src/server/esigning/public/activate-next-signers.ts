import { mintRecipientToken } from "../mint-recipient-token";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { isMyTurn, type SigningOrderMode, type TurnRecipient } from "./is-my-turn";

// Moves every queued signer whose turn has come to NOTIFIED and gives each a fresh link (staff can copy it, and the
// email goes out when the delivery method is email). Returns their ids so the caller can send the links.
export async function activateNextSigners(
  tx: ScopedTx,
  workspaceId: string,
  envelopeId: string,
  mode: SigningOrderMode,
): Promise<string[]> {
  const rows = await tx.esigningEnvelopeRecipient.findMany({
    where: { workspaceId, envelopeId },
    select: { id: true, type: true, status: true, signingOrder: true, signingGroup: true, removedAt: true, email: true },
  });
  const all: TurnRecipient[] = rows;
  const due = all.filter((r) => r.status === "QUEUED" && isMyTurn(all, r, mode)).map((r) => r.id);
  // { shared: true }: staff pass the link on themselves, so the certificate must not say it was sent.
  const envelope = due.length > 0 ? await tx.esigningEnvelope.findFirst({ where: { workspaceId, id: envelopeId }, select: { deliveryMethod: true } }) : null;
  // { mailDue: true }: as activateRecipient writes it, for a signer whose email goes out after the commit.
  const emailed = new Set(rows.filter((row) => envelope?.deliveryMethod === "EMAIL" && row.email).map((row) => row.id));
  for (const id of due) {
    const metadata = envelope?.deliveryMethod === "SHARE_LINK" ? { shared: true } : emailed.has(id) ? { mailDue: true } : undefined;
    const minted = mintRecipientToken();
    const moved = await tx.esigningEnvelopeRecipient.updateMany({
      where: { workspaceId, id, status: "QUEUED" },
      data: { status: "NOTIFIED", accessTokenHash: minted.hash, accessTokenEncrypted: minted.encrypted, sessionVersion: { increment: 1 } },
    });
    if (moved.count === 1) {
      await tx.esigningEnvelopeEvent.create({ data: { workspaceId, envelopeId, recipientId: id, action: "SENT", metadata } });
    }
  }
  return due;
}
