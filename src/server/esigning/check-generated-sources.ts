import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { signedSourceProblem } from "./signed-source-problem";

export type EnvelopeSource = { id: string; fileName: string; originalHash: string; generatedDocumentId: string | null; problem: string | null; toRead: boolean | null };

// An envelope's documents in order, each with why it cannot be sent as it stands (problem). Only a document made in Oakportal can have one:
// uploads and SharePoint files are the envelope's own copies. The send passes its own transaction, so the check and the send are made
// together; hold the documents' locks first (lockGeneratedDocument).
export async function checkGeneratedSources(ctx: Ctx, envelopeId: string, client?: ScopedTx): Promise<EnvelopeSource[]> {
  const db = client ?? getScopedDb(ctx);
  const rows = await db.esigningEnvelopeDocument.findMany({
    where: { envelopeId },
    select: { id: true, fileName: true, originalHash: true, generatedDocumentId: true, toRead: true },
    orderBy: { sortOrder: "asc" },
  });
  const ids = rows.flatMap((row) => (row.generatedDocumentId ? [row.generatedDocumentId] : []));
  if (ids.length === 0) return rows.map((row) => ({ ...row, problem: null }));
  const documents = await db.generatedDocument.findMany({ where: { id: { in: ids } }, select: { id: true, status: true, deletedAt: true, pdfFileId: true } });
  const files = await db.storedFile.findMany({ where: { id: { in: documents.flatMap((row) => (row.pdfFileId ? [row.pdfFileId] : [])) } }, select: { id: true, sha256: true } });
  return rows.map((row) => {
    if (!row.generatedDocumentId) return { ...row, problem: null };
    const document = documents.find((item) => item.id === row.generatedDocumentId);
    const pdfSha256 = files.find((file) => file.id === document?.pdfFileId)?.sha256 ?? null;
    return { ...row, problem: signedSourceProblem(row.fileName, row.originalHash, document ? { status: document.status, deletedAt: document.deletedAt, pdfSha256 } : null) };
  });
}
