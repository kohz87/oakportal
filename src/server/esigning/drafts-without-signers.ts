import { isRecord } from "@/lib/db/is-record";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Which of these envelopes are drafts that nobody signs yet, as a press that was stopped halfway leaves one. One a batch has begun is left out: the batch goes on with it.
export async function draftsWithoutSigners(db: Pick<ScopedTx, "esigningEnvelope" | "esigningEnvelopeRecipient">, envelopeIds: readonly string[]): Promise<string[]> {
  if (envelopeIds.length === 0) return [];
  const drafts = await db.esigningEnvelope.findMany({ where: { id: { in: [...envelopeIds] }, status: "DRAFT", deletedAt: null }, select: { id: true, metadata: true } });
  const signers = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId: { in: drafts.map(({ id }) => id) }, type: "SIGNER", removedAt: null }, select: { envelopeId: true } });
  return drafts.filter(({ id, metadata }) => !(isRecord(metadata) && metadata.madeByBatch === false) && !signers.some(({ envelopeId }) => envelopeId === id)).map(({ id }) => id);
}
