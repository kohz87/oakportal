import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError } from "@/lib/errors";
import { blankKeys } from "@/lib/live-doc/blank-keys";
import { leftBlankKeys } from "@/lib/live-doc/left-blank-keys";
import { liveChangeSummary } from "@/lib/live-doc/live-change-summary";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { stampLiveLetter } from "@/lib/live-doc/stamp-live-letter";
import { livePlaceholderData } from "@/lib/live-doc/live-placeholder-data";
import type { TypedIds } from "@/lib/live-doc/mask-typed-ids";
import { discardReplacedDocx } from "../discard-replaced-docx";
import { scrubIdNumbers } from "../id-numbers/scrub-id-numbers";
import { writeIdNumberAudit } from "../id-numbers/write-id-number-audit";
import { refreshMissingPlaceholders } from "../refresh-missing-placeholders";
import { renderDocumentPdf } from "../render-document-pdf";
import { storedSignAnchors } from "../stored-sign-anchors";
import { keepDocumentVersion } from "../versions/keep-document-version";
import { startDocumentChange } from "../versions/start-document-change";
import { keepTypedIds } from "./keep-typed-ids";
import { printLiveHtml } from "./print-live-html";

// Stores a changed live document: its text, its values (for automations too), the page printed from them and a new version, in one transaction that first refuses a
// document out for signing or changed since it was read. Where its signature blocks stand is stored with the PDF it was read from. The PDF is printed before it and thrown away again when the save does not take.
export async function writeLiveDocument(
  ctx: Ctx,
  input: {
    doc: Parameters<typeof renderDocumentPdf>[1] & { id: string; revision: number };
    before: LiveDocument;
    after: LiveDocument;
    // The full numbers behind the typed ID numbers, which are masked in after.
    typedIds: TypedIds;
    reason: "saved" | "refreshed";
  },
): Promise<{ revision: number; number: number }> {
  const { doc, before, typedIds, reason } = input;
  const after = stampLiveLetter(before, input.after);
  const secrets = new Set<string>();
  try {
    const { html, idAudit, ids } = await printLiveHtml(ctx, after, secrets, typedIds);
    const { id: pdfFileId, signAnchors, letterhead } = await renderDocumentPdf(ctx, doc, html);
    const change = liveChangeSummary(before, after);
    const saving = getScopedDb(ctx).$transaction(async (tx) => {
      const old = await startDocumentChange(tx, ctx, doc.id);
      const result = await tx.generatedDocument.updateMany({
        where: { id: doc.id, status: "DRAFT", deletedAt: null, revision: doc.revision, liveState: { not: Prisma.DbNull } },
        data: { content: html, contentJson: toInputJson(after.doc), liveState: toInputJson(after.state), placeholderData: toInputJson(livePlaceholderData(old.placeholderData, after.state)), pdfFileId, signAnchors: storedSignAnchors(pdfFileId, signAnchors, { letterhead, ids }), docxFileId: null, revision: { increment: 1 } },
      });
      if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Reload it and edit again.");
      await keepTypedIds(tx, doc.id, typedIds);
      await refreshMissingPlaceholders(tx, doc.id, blankKeys(after), { blank: leftBlankKeys(after) });
      if (idAudit) {
        const item = await tx.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: doc.id }, orderBy: { createdAt: "desc" }, select: { batchId: true } });
        await writeIdNumberAudit(tx, ctx, { batchId: item?.batchId ?? doc.id, ...idAudit, regenerated: true });
      }
      const number = await keepDocumentVersion(tx, ctx, { documentId: doc.id, reason });
      await writeAudit(tx, ctx, {
        action: reason === "saved" ? "DOCUMENT_CONTENT_EDITED" : "DOCUMENT_VALUES_REFRESHED",
        resource: "generation",
        resourceId: doc.id,
        summary: change.summary + " in " + doc.title,
        before: { revision: doc.revision },
        after: { revision: doc.revision + 1, version: number, fields: change.fields, peopleFields: change.people, peopleAdded: change.added, peopleTakenOut: change.removed, sectionsOn: change.on, sectionsOff: change.off, sectionsAdded: change.sectionsAdded, sectionsRemoved: change.sectionsRemoved, sectionsMoved: change.moved, text: change.text },
      });
      return { number, oldDocx: old.docxFileId };
    });
    const { number, oldDocx } = await saving.catch(async (err: unknown) => {
      await discardReplacedDocx(ctx, pdfFileId);
      throw err;
    });
    await discardReplacedDocx(ctx, oldDocx);
    return { revision: doc.revision + 1, number };
  } catch (err) {
    throw secrets.size > 0 ? scrubIdNumbers(err, secrets) : err;
  }
}
