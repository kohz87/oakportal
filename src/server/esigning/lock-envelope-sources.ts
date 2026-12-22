import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { lockGeneratedDocument } from "@/server/generation/versions/lock-generated-document";

// Locks the generated documents of an envelope until the transaction ends, in id order. The order every transaction keeps, so that none
// waits for another in a circle: documents first (by id), the envelope after. Call it before anything touches the envelope's row.
export async function lockEnvelopeSources(tx: ScopedTx, ctx: Ctx, envelopeId: string): Promise<void> {
  const rows = await tx.esigningEnvelopeDocument.findMany({ where: { envelopeId, generatedDocumentId: { not: null } }, select: { generatedDocumentId: true } });
  const ids = [...new Set(rows.flatMap((row) => (row.generatedDocumentId ? [row.generatedDocumentId] : [])))].sort();
  for (const id of ids) await lockGeneratedDocument(tx, ctx.workspaceId, id);
}
