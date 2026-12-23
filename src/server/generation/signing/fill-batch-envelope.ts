import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { removeEnvelopeDocument } from "@/server/esigning/remove-envelope-document";

// Puts the documents of a batch in its draft envelope, in their order and under the names that were checked. An envelope of an earlier press that holds others (one was made anew
// or renamed since) is filled again.
export async function fillBatchEnvelope(ctx: Ctx, envelopeId: string, documents: readonly { id: string; title: string; toRead: boolean }[]): Promise<void> {
  const list = () => getScopedDb(ctx).esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { id: true, generatedDocumentId: true, fileName: true } });
  const fits = (row: Awaited<ReturnType<typeof list>>[number]) => documents.some(({ id, title }) => id === row.generatedDocumentId && title + ".pdf" === row.fileName);
  let there = await list();
  if (!there.every(fits)) {
    for (const { id } of there) await removeEnvelopeDocument(ctx, { envelopeId, envelopeDocumentId: id });
    there = [];
  }
  for (const { id, toRead } of documents) {
    if (!there.some((row) => row.generatedDocumentId === id)) await addEnvelopeDocument(ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: id }, toRead });
  }
  if (!(await list()).every(fits)) throw new ConflictError("A document was renamed just now, so nothing was sent.");
}
