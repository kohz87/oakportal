import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The fingerprint of the PDF of each document as it was when it was checked, by its id in the envelope. The send refuses any other file (assertDocumentsSeen).
export async function batchFilesSeen(ctx: Ctx, envelopeId: string, documents: readonly { id: string; pdfFileId: string | null }[]): Promise<Record<string, string>> {
  const db = getScopedDb(ctx);
  const [rows, files] = await Promise.all([
    db.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { id: true, generatedDocumentId: true } }),
    db.storedFile.findMany({ where: { id: { in: documents.flatMap(({ pdfFileId }) => pdfFileId ?? []) } }, select: { id: true, sha256: true } }),
  ]);
  return Object.fromEntries(rows.flatMap((row) => {
    const file = files.find(({ id }) => id === documents.find((one) => one.id === row.generatedDocumentId)?.pdfFileId);
    return file ? [[row.id, file.sha256]] : [];
  }));
}
