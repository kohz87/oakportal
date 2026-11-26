import { NotFoundError } from "@/lib/errors";
import { filedCopyProcessingData } from "./filed-copy-processing-data";
import type { VaultDb } from "./vault-db";

// The document and its processing record in the active workspace. Deleted documents are found only when
// includeDeleted is set.
export async function loadVaultDocumentRow(
  db: VaultDb,
  documentId: string,
  options: { includeDeleted?: boolean } = {},
) {
  const document = await db.document.findFirst({
    where: { id: documentId, ...(options.includeDeleted ? {} : { deletedAt: null }) },
  });
  if (!document) throw new NotFoundError("Document not found.");
  // Safety net only: filing paths create the processing record with the document. A document that still has none gets one
  // here, with the same fields, so it can be viewed, tagged and linked like any other.
  let processing = await db.processingDocument.findFirst({ where: { documentId: document.id } });
  if (!processing) {
    const file = await db.storedFile.findFirst({ where: { id: document.fileId }, select: { sha256: true } });
    const data = filedCopyProcessingData(document.workspaceId, document.id, file?.sha256 ?? null);
    processing = await db.processingDocument.upsert({
      where: { workspaceId_documentId: { workspaceId: document.workspaceId, documentId: document.id } },
      create: data,
      update: {},
    });
  }
  return { document, processing };
}
