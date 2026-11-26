import type { VaultDb } from "./vault-db";

export interface VaultLinkView {
  linkId: string;
  direction: "from" | "to";
  otherDocumentId: string;
  otherFileName: string;
  linkType: string;
  notes: string | null;
}

// Links between this document and other vault documents, in either direction.
export async function loadVaultLinks(db: VaultDb, processingDocumentId: string): Promise<VaultLinkView[]> {
  const links = await db.documentLink.findMany({
    where: { OR: [{ sourceDocumentId: processingDocumentId }, { targetDocumentId: processingDocumentId }] },
    orderBy: { linkedAt: "desc" },
    select: { id: true, sourceDocumentId: true, targetDocumentId: true, linkType: true, notes: true },
  });
  const otherIds = links.map((link) =>
    link.sourceDocumentId === processingDocumentId ? link.targetDocumentId : link.sourceDocumentId,
  );
  const others = await db.processingDocument.findMany({
    where: { id: { in: otherIds } },
    select: { id: true, documentId: true },
  });
  const documents = await db.document.findMany({
    where: { id: { in: others.map((other) => other.documentId) } },
    select: { id: true, fileName: true },
  });
  const docByProcessing = new Map(others.map((other) => [other.id, other.documentId]));
  const nameByDocument = new Map(documents.map((doc) => [doc.id, doc.fileName]));
  return links.flatMap((link) => {
    const outgoing = link.sourceDocumentId === processingDocumentId;
    const otherDocumentId = docByProcessing.get(outgoing ? link.targetDocumentId : link.sourceDocumentId);
    const otherFileName = otherDocumentId ? nameByDocument.get(otherDocumentId) : undefined;
    if (!otherDocumentId || !otherFileName) return [];
    return [
      {
        linkId: link.id,
        direction: outgoing ? "to" : "from",
        otherDocumentId,
        otherFileName,
        linkType: link.linkType,
        notes: link.notes,
      },
    ];
  });
}
