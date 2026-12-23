import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJson } from "@/lib/db/to-input-json";
import { ConflictError, ValidationError } from "@/lib/errors";
import { documentVersionSummarySchema } from "@/lib/live-doc/document-version-summary";
import { leftBlankKeys } from "@/lib/live-doc/left-blank-keys";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { discardReplacedDocx } from "../discard-replaced-docx";
import { scrubIdNumbers } from "../id-numbers/scrub-id-numbers";
import { writeIdNumberAudit } from "../id-numbers/write-id-number-audit";
import { loadTypedIds } from "../live/load-typed-ids";
import { printLiveHtml } from "../live/print-live-html";
import { readStoredLive } from "../live/read-stored-live";
import { isWordDocument } from "../is-word-document";
import { loadLiveDocument } from "../load-live-document";
import { renderDocumentPdf } from "../render-document-pdf";
import { storedSignAnchors } from "../stored-sign-anchors";
import { findNewestVersionNumber } from "./find-newest-version-number";
import { getDocumentVersion } from "./get-document-version";
import { keepDocumentVersion } from "./keep-document-version";
import { readVersionWordFile } from "./read-version-word-file";
import { restoreBlockedReason } from "./restore-blocked-reason";
import { startDocumentChange } from "./start-document-change";

// Puts an older version of a draft back as a new version, so a restore can itself be undone: its text or Word file, the PDF printed from it,
// its page size, the values it was filled with, and which fields it still lacked, so finalising is refused or allowed as it was then. The name, comments and company stay.
// seenVersion is the newest version the page showed.
export async function restoreDocumentVersion(ctx: Ctx, input: { documentId: string; number: number; seenVersion: number }): Promise<{ number: number }> {
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  const { documentId } = input;
  const doc = await loadLiveDocument(ctx, documentId);
  const blocked = restoreBlockedReason(doc.status);
  if (blocked) throw new ConflictError(blocked);
  const old = await getDocumentVersion(ctx, documentId, input.number);
  const word = isWordDocument({ ...doc, contentJson: old.contentJson });
  if (word && !(await readVersionWordFile(ctx, doc, old))) {
    throw new ValidationError("The Word file of version " + old.number + " can't be found any more, so this version can't be restored.");
  }
  // A live document's version holds no printed page: it is printed again, with the ID numbers this person may print today.
  const live = readStoredLive(old);
  const secrets = new Set<string>();
  const page = live ? await printLiveHtml(ctx, live, secrets, await loadTypedIds(getScopedDb(ctx), documentId)) : null;
  const content = page?.html ?? old.content;
  if (content === null) throw new ValidationError("This version can't be restored: its text is missing.");
  const summary = documentVersionSummarySchema.parse(old.summary);
  const pdfThere = !live && old.pdfFileId !== null && (await readStoredFile(ctx, old.pdfFileId).then(() => true, () => false));
  const printed = word || pdfThere ? null : await renderDocumentPdf(ctx, { ...doc, pageSize: summary.pageSize }, content).catch((err: unknown) => {
    throw secrets.size > 0 ? scrubIdNumbers(err, secrets) : err;
  });
  try {
    const { number, oldDocx } = await getScopedDb(ctx).$transaction(async (tx) => {
      const before = await startDocumentChange(tx, ctx, documentId);
      const nowBlocked = restoreBlockedReason(before.status);
      if (nowBlocked) throw new ConflictError(nowBlocked);
      const newest = await findNewestVersionNumber(tx, documentId);
      if (newest !== input.seenVersion) throw new ConflictError("This document was changed by someone else. Reload the page and try again.");
      if (old.number === newest) throw new ValidationError("This is already the current version.");
      await tx.generatedDocument.update({
        where: { id: documentId },
        data: {
          content,
          contentJson: old.contentJson === null ? Prisma.DbNull : toInputJson(old.contentJson),
          liveState: live ? toInputJson(live.state) : Prisma.DbNull,
          docxFileId: old.docxFileId,
          pdfFileId: printed?.id ?? (pdfThere ? old.pdfFileId : null),
          signAnchors: printed ? storedSignAnchors(printed.id, printed.signAnchors, page ? { letterhead: printed.letterhead, ids: page.ids } : undefined) : pdfThere ? storedSignAnchors(old.pdfFileId, summary.signAnchors ?? []) : Prisma.DbNull,
          pageSize: summary.pageSize,
          // An older version that did not keep its values gets none: nothing may act on the values of another text.
          placeholderData: summary.placeholderData ? toInputJson(summary.placeholderData) : Prisma.DbNull,
          revision: { increment: 1 },
        },
      });
      if (summary.diagnostics) {
        const item = await tx.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { id: true } });
        if (item) await tx.documentGenerationBatchItem.updateMany({ where: { id: item.id }, data: { validationDiagnostics: toInputJson({ ...summary.diagnostics, ...(live ? { blank: leftBlankKeys(live) } : {}) }) } });
      }
      if (page?.idAudit) {
        const item = await tx.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { batchId: true } });
        await writeIdNumberAudit(tx, ctx, { batchId: item?.batchId ?? documentId, ...page.idAudit, regenerated: true });
      }
      const number = await keepDocumentVersion(tx, ctx, { documentId, reason: "restored", restoredFrom: old.number });
      await writeAudit(tx, ctx, {
        action: "DOCUMENT_VERSION_RESTORED",
        resource: "generation",
        resourceId: documentId,
        summary: "Restored version " + old.number + " of " + before.title,
        before: { version: newest, revision: before.revision },
        after: { version: number, revision: before.revision + 1, restoredFrom: old.number },
      });
      return { number, oldDocx: before.docxFileId };
    });
    // Only a text document's download copy goes; a Word document's file is named by its version.
    await discardReplacedDocx(ctx, oldDocx);
    return { number };
  } catch (err) {
    await discardReplacedDocx(ctx, printed?.id ?? null);
    throw secrets.size > 0 ? scrubIdNumbers(err, secrets) : err;
  }
}
