import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Rewrites who signs which document from the fields placed: each live signer gets one assignment per document where they have a field, and one per
// document that goes along to be read.
// The rows of every live recipient are replaced; there is no audit of its own (the caller audits the change).
export async function syncSignerDocuments(tx: ScopedTx, ctx: Ctx, envelopeId: string): Promise<void> {
  const signers = await tx.esigningEnvelopeRecipient.findMany({
    where: { envelopeId, removedAt: null, type: "SIGNER" },
    select: { id: true },
  });
  const signerIds = signers.map((signer) => signer.id);
  const fields = signerIds.length === 0
    ? []
    : await tx.esigningDocumentFieldDefinition.findMany({
        where: { envelopeId, recipientId: { in: signerIds } },
        select: { recipientId: true, documentId: true },
      });
  const pairs = new Map<string, { recipientId: string; documentId: string }>();
  for (const field of fields) pairs.set(field.recipientId + "|" + field.documentId, field);
  const toRead = await tx.esigningEnvelopeDocument.findMany({ where: { envelopeId, toRead: true }, select: { id: true } });
  for (const recipientId of signerIds) for (const { id } of toRead) pairs.set(recipientId + "|" + id, { recipientId, documentId: id });
  await tx.esigningRecipientDocument.deleteMany({ where: { envelopeId, recipient: { removedAt: null } } });
  if (pairs.size > 0) {
    await tx.esigningRecipientDocument.createMany({
      data: [...pairs.values()].map((pair) => ({
        workspaceId: ctx.workspaceId,
        envelopeId,
        recipientId: pair.recipientId,
        documentId: pair.documentId,
      })),
    });
  }
}
