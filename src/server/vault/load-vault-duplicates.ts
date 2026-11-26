import type { VaultDb } from "./vault-db";

export interface VaultDuplicateView {
  status: string;
  reason: string | null;
  original: { documentId: string; fileName: string } | null;
  copies: { documentId: string; fileName: string }[];
  decisions: { id: string; decision: string; reason: string | null; decidedById: string; decidedAt: Date }[];
}

// Duplicate state of a document: the copy it was matched to, the copies that point at it, and the decisions taken.
export async function loadVaultDuplicates(
  db: VaultDb,
  processing: { id: string; duplicateStatus: string; duplicateOfId: string | null; duplicateReason: string | null },
): Promise<VaultDuplicateView> {
  const originalRow = processing.duplicateOfId
    ? await db.processingDocument.findFirst({ where: { id: processing.duplicateOfId }, select: { documentId: true } })
    : null;
  const copyRows = await db.processingDocument.findMany({
    where: { duplicateOfId: processing.id },
    select: { documentId: true },
  });
  const docIds = [...(originalRow ? [originalRow.documentId] : []), ...copyRows.map((row) => row.documentId)];
  const docs = docIds.length
    ? await db.document.findMany({ where: { id: { in: docIds } }, select: { id: true, fileName: true } })
    : [];
  const nameById = new Map(docs.map((doc) => [doc.id, doc.fileName]));
  const decisions = await db.duplicateDecision.findMany({
    where: { processingDocumentId: processing.id },
    orderBy: { decidedAt: "desc" },
    select: { id: true, decision: true, reason: true, decidedById: true, decidedAt: true },
  });
  const original = originalRow ? { documentId: originalRow.documentId, fileName: nameById.get(originalRow.documentId) ?? "" } : null;
  return {
    status: processing.duplicateStatus,
    reason: processing.duplicateReason,
    original: original && original.fileName ? original : null,
    copies: copyRows.flatMap((row) => {
      const fileName = nameById.get(row.documentId);
      return fileName ? [{ documentId: row.documentId, fileName }] : [];
    }),
    decisions,
  };
}
