import type { ScopedTx } from "@/lib/db/scoped-types";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { recordsOfKeys } from "@/lib/live-doc/people/records-of-keys";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { readDocumentAnchors } from "@/server/generation/read-document-anchors";

export interface EnvelopeAnchors {
  /** The document of the envelope, not the generated document. */
  documentId: string;
  fileName: string;
  anchors: SignAnchor[];
  /** What its keys were read from, where that is another record (recordsOfKeys). */
  records: ReadonlyMap<string, readonly string[]>;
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
    select: { id: true, pdfFileId: true, signAnchors: true, contentJson: true, liveState: true },
  });
  const byId = new Map(generated.map((document) => [document.id, document]));
  return documents.flatMap((document) => {
    const source = byId.get(document.generatedDocumentId!);
    const anchors = source ? readDocumentAnchors(source).filter((anchor) => anchor.page <= document.pageCount) : [];
    const live = source && anchors.length > 0 ? readStoredLive(source) : null;
    return anchors.length === 0 ? [] : [{ documentId: document.id, fileName: document.fileName, anchors, records: live ? recordsOfKeys(live.state) : new Map() }];
  });
}
