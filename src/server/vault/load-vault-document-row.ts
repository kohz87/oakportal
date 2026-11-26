import { NotFoundError } from "@/lib/errors";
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
  const processing = await db.processingDocument.findFirst({ where: { documentId: document.id } });
  if (!processing) throw new NotFoundError("Document not found.");
  return { document, processing };
}
