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
  // Copies filed outside the upload flow (signed e-sign copies, seeded files) have no processing record yet; create it
  // on first open so they can be viewed, tagged and linked like any other document.
  const processing =
    (await db.processingDocument.findFirst({ where: { documentId: document.id } })) ??
    (await db.processingDocument.upsert({
      where: { workspaceId_documentId: { workspaceId: document.workspaceId, documentId: document.id } },
      create: { workspaceId: document.workspaceId, documentId: document.id },
      update: {},
    }));
  return { document, processing };
}
