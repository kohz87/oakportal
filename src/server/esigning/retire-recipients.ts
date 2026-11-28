import type { Ctx } from "@/lib/ctx/types";
import { findRecipientsWithHistory } from "./find-recipients-with-history";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Takes every active recipient that is not in keepIds off the envelope. A recipient with no trail is deleted. One with
// events, email deliveries or field values is kept with removedAt set, so the trail stays complete: its link stops
// working, its email is freed (the address is recorded in the audit event) and its document assignments are dropped.
export async function retireRecipients(
  tx: ScopedTx,
  ctx: Ctx,
  envelopeId: string,
  keepIds: string[],
): Promise<{ deleted: number; retired: number }> {
  const dropped = await tx.esigningEnvelopeRecipient.findMany({
    where: { envelopeId, removedAt: null, id: { notIn: keepIds } },
    select: { id: true, name: true, email: true },
  });
  const withHistory = await findRecipientsWithHistory(tx, dropped.map((row) => row.id));
  const toDelete = dropped.filter((row) => !withHistory.has(row.id)).map((row) => row.id);
  const toRetire = dropped.filter((row) => withHistory.has(row.id));
  if (toDelete.length > 0) await tx.esigningEnvelopeRecipient.deleteMany({ where: { id: { in: toDelete } } });
  const now = new Date();
  for (const row of toRetire) {
    await tx.esigningEnvelopeRecipient.update({
      where: { id: row.id },
      data: { removedAt: now, email: null, accessTokenHash: null, accessTokenEncrypted: null, sessionVersion: { increment: 1 } },
    });
    await tx.esigningRecipientDocument.deleteMany({ where: { recipientId: row.id } });
    await tx.esigningDocumentFieldDefinition.deleteMany({ where: { recipientId: row.id, values: { none: {} } } });
    await writeEnvelopeEvent(tx, ctx, {
      envelopeId,
      recipientId: row.id,
      action: "CORRECTED",
      metadata: { change: "recipient_removed", name: row.name, email: row.email },
    });
  }
  return { deleted: toDelete.length, retired: toRetire.length };
}
