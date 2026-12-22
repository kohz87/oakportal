import type { ScopedTx } from "@/lib/db/scoped-types";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { readDocumentAnchors } from "@/server/generation/read-document-anchors";

export interface EnvelopeAnchors {
  /** The document of the envelope, not the generated document. */
  documentId: string;
  fileName: string;
  anchors: SignAnchor[];
}

// The signature blocks of an envelope's generated documents, in the order of the envelope; documents without any are left out. Only a
// finalised document counts: the PDF of one that was unlocked can already differ from the one in the envelope.
export async function loadEnvelopeAnchors(db: Pick<ScopedTx, "esigningEnvelopeDocument" | "generatedDocument">, envelopeId: string): Promise<EnvelopeAnchors[]> {
  const documents = await db.esigningEnvelopeDocument.findMany({
    where: { envelopeId, generatedDocumentId: { not: null } },
    select: { id: true, fileName: true, pageCount: true, generatedDocumentId: true },
    orderBy: { sortOrder: "asc" },
  });
  if (documents.length === 0) return [];
  const generated = await db.generatedDocument.findMany({
    where: { id: { in: documents.flatMap((document) => document.generatedDocumentId ?? []) }, status: "FINALIZED", deletedAt: null },
    select: { id: true, pdfFileId: true, signAnchors: true },
  });
  const byId = new Map(generated.map((document) => [document.id, document]));
  return documents.flatMap((document) => {
    const source = byId.get(document.generatedDocumentId!);
    const anchors = source ? readDocumentAnchors(source).filter((anchor) => anchor.page <= document.pageCount) : [];
    return anchors.length === 0 ? [] : [{ documentId: document.id, fileName: document.fileName, anchors }];
  });
}
