import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import type { DocumentVersionReason } from "@/lib/live-doc/document-version-reason";
import type { DocumentVersionSummary } from "@/lib/live-doc/document-version-summary";
import { createdByFor } from "../created-by-for";
import { isWordDocument } from "../is-word-document";
import { readDocumentAnchors } from "../read-document-anchors";
import { findNewestVersionNumber } from "./find-newest-version-number";

// Keeps the document as it now stands as its next version. Every write that changes what a document says, and finalising, calls this last in
// the same transaction, so a failed save leaves no version and no version is missing. Hold the document's lock (startDocumentChange, or
// lockGeneratedDocument when the text does not change).
export async function keepDocumentVersion(
  tx: ScopedTx,
  ctx: Ctx,
  { documentId, reason, restoredFrom }: { documentId: string; reason: DocumentVersionReason; restoredFrom?: number },
): Promise<number> {
  const doc = await tx.generatedDocument.findFirstOrThrow({ where: { id: documentId } });
  const item = await tx.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { validationDiagnostics: true } });
  const anchors = readDocumentAnchors(doc);
  const live = doc.liveState !== null;
  const number = (await findNewestVersionNumber(tx, documentId)) + 1;
  await tx.generatedDocumentVersion.create({
    data: {
      workspaceId: ctx.workspaceId,
      documentId,
      number,
      revision: doc.revision,
      reason,
      restoredFrom,
      content: live ? null : doc.content,
      contentJson: doc.contentJson === null ? Prisma.DbNull : toInputJson(doc.contentJson),
      liveState: live ? toInputJson(doc.liveState) : Prisma.DbNull,
      // The Word file of a text document is only a copy made for a download; it is made again when asked for.
      docxFileId: isWordDocument(doc) ? doc.docxFileId : null,
      pdfFileId: doc.pdfFileId,
      summary: toInputJson({
        pageSize: doc.pageSize,
        diagnostics: (item?.validationDiagnostics ?? null) as DocumentVersionSummary["diagnostics"],
        placeholderData: doc.placeholderData as DocumentVersionSummary["placeholderData"],
        ...(anchors.length > 0 ? { signAnchors: anchors } : {}),
      } satisfies DocumentVersionSummary),
      ...(reason === "before_history" ? { createdAt: doc.updatedAt } : { savedById: createdByFor(ctx) }),
    },
  });
  return number;
}
