import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { assertDraftDocument } from "./assert-draft-document";
import { discardReplacedDocx } from "./discard-replaced-docx";
import { loadLiveDocument } from "./load-live-document";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { WORD_DOCUMENT_NO_EDIT } from "@/lib/templates/word-template-notes";
import { findUnfilledPlaceholders } from "./find-unfilled-placeholders";
import { prepareDocumentBody } from "./prepare-document-body";
import { refreshMissingPlaceholders } from "./refresh-missing-placeholders";
import { renderDocumentPdf } from "./render-document-pdf";
import { updateDocumentContentSchema } from "./schemas";
import { storedSignAnchors } from "./stored-sign-anchors";
import { keepDocumentVersion } from "./versions/keep-document-version";
import { startDocumentChange } from "./versions/start-document-change";
import { wrapDocumentHtml } from "./wrap-document-html";

const HAS_CONTENT = /<(img|hr|table)[\s>]/i;

// Saves the edited text of a draft: sanitised with the template rules, the PDF printed again, the revision raised,
// the version kept and one audit entry written. The saved text is scanned again for unfilled {{placeholders}}, so a person who filled
// them in by hand is no longer blocked from finalising. The revision the editor opened must still be current. Agents are refused.
export async function updateDocumentContent(ctx: Ctx, input: unknown) {
  const { documentId, html, revision } = parseOrThrow(updateDocumentContentSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  assertDraftDocument(doc);
  if (isOakDocTemplate(doc.contentJson)) throw new ValidationError(WORD_DOCUMENT_NO_EDIT);
  // Its text and values are saved by save-live-document.ts; plain HTML would lose its fields.
  if (doc.liveState !== null) throw new ConflictError("This document has live fields now. Reload the page to edit it.");
  if (doc.revision !== revision) throw new ConflictError("This document was changed by someone else. Reload it and edit again.");
  const body = prepareDocumentBody(html);
  if (body.replace(/<[^>]*>/g, "").trim() === "" && !HAS_CONTENT.test(body)) {
    throw new ValidationError("The document cannot be empty.");
  }
  const content = wrapDocumentHtml(body, pageFontOf(doc.content));
  const unfilled = findUnfilledPlaceholders(body);
  const { id: pdfFileId, signAnchors } = await renderDocumentPdf(ctx, doc, content);
  const saving = getScopedDb(ctx).$transaction(async (tx) => {
    const before = await startDocumentChange(tx, ctx, documentId);
    const result = await tx.generatedDocument.updateMany({
      where: { id: documentId, status: "DRAFT", deletedAt: null, revision },
      data: { content, contentJson: Prisma.DbNull, pdfFileId, signAnchors: storedSignAnchors(pdfFileId, signAnchors), docxFileId: null, revision: { increment: 1 } },
    });
    if (result.count !== 1) throw new ConflictError("This document was changed by someone else. Reload it and edit again.");
    await refreshMissingPlaceholders(tx, documentId, unfilled);
    await keepDocumentVersion(tx, ctx, { documentId, reason: "saved" });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_CONTENT_EDITED",
      resource: "generation",
      resourceId: documentId,
      summary: "Edited the text of " + doc.title,
      before: { revision, characters: doc.content.length },
      after: { revision: revision + 1, characters: content.length },
    });
    return { revision: revision + 1, oldDocx: before.docxFileId };
  });
  const saved = await saving.catch(async (err: unknown) => {
    await discardReplacedDocx(ctx, pdfFileId);
    throw err;
  });
  await discardReplacedDocx(ctx, saved.oldDocx);
  return { documentId, revision: saved.revision };
}
