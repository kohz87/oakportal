import { writeAudit } from "@/lib/audit/write-audit";
import { countNoun } from "@/lib/labels/count-noun";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError } from "@/lib/errors";
import type { Document, ProcessingDocument } from "@/generated/prisma/client";
import { recordVaultEvent } from "../record-vault-event";
import type { NewVaultPage } from "../vault-types";
import { formatPageRange } from "./format-page-range";
import type { PageRange } from "./split-types";

export interface SplitPartRows {
  range: PageRange;
  fileId: string;
  fileName: string;
  fileHash: string;
  pages: NewVaultPage[];
}

// Writes every row of a split in one transaction: a Document and ProcessingDocument per part (in the state an upload of the same pages reaches: EXTRACTION_DONE, since the text is copied),
// the pages with their text re-numbered from 1, the contact links, a link from the original to each part, history, one
// audit entry, and the original marked SPLIT_DONE. The original's status is changed only if it was not already split.
export async function writeSplitRows(
  ctx: Ctx,
  original: { document: Document; processing: ProcessingDocument },
  contactIds: string[],
  parts: SplitPartRows[],
): Promise<string[]> {
  const { workspaceId, userId } = ctx;
  if (!userId) throw new PermissionError("Sign in to split documents.");
  const { document, processing } = original;
  return getScopedDb(ctx).$transaction(async (tx) => {
    const marked = await tx.processingDocument.updateMany({
      where: { id: processing.id, pipelineStatus: { not: "SPLIT_DONE" } },
      data: { pipelineStatus: "SPLIT_DONE" },
    });
    if (marked.count !== 1) throw new ConflictError("This document was already split.");
    const partIds: string[] = [];
    for (const part of parts) {
      const created = await tx.document.create({
        data: {
          workspaceId,
          companyId: document.companyId,
          fileId: part.fileId,
          documentType: "PDF",
          category: document.category,
          subCategory: document.subCategory,
          fileName: part.fileName,
          originalFileName: part.fileName,
          uploadedById: userId,
          uploadedByName: ctx.actorName ?? null,
        },
      });
      const partProcessing = await tx.processingDocument.create({
        data: {
          workspaceId,
          documentId: created.id,
          pageCount: part.range.to - part.range.from + 1,
          fileHash: part.fileHash,
          contentTypeDetected: "application/pdf",
          pipelineStatus: "EXTRACTION_DONE",
          canRetry: true,
          uploadSource: processing.uploadSource,
        },
      });
      await tx.documentPage.createMany({
        data: part.pages.map((page) => ({ ...page, workspaceId, processingDocumentId: partProcessing.id })),
      });
      if (contactIds.length > 0) {
        await tx.documentContactLink.createMany({
          data: contactIds.map((contactId) => ({ workspaceId, documentId: created.id, contactId, createdById: userId })),
        });
      }
      await tx.documentLink.create({
        data: {
          workspaceId,
          sourceDocumentId: processing.id,
          targetDocumentId: partProcessing.id,
          linkType: "RELATED",
          notes: "Split from " + document.fileName + ", pages " + formatPageRange(part.range),
          linkedById: userId,
        },
      });
      await recordVaultEvent(tx, ctx, {
        processingDocumentId: partProcessing.id,
        companyId: document.companyId,
        eventType: "SPLIT_FROM",
        toState: "EXTRACTION_DONE",
        reason: "Pages " + formatPageRange(part.range) + " of " + document.fileName,
      });
      partIds.push(created.id);
    }
    await recordVaultEvent(tx, ctx, {
      processingDocumentId: processing.id,
      companyId: document.companyId,
      eventType: "SPLIT",
      fromState: processing.pipelineStatus,
      toState: "SPLIT_DONE",
      reason: "Split into " + countNoun(parts.length, "document"),
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_SPLIT",
      resource: "vault",
      resourceId: document.id,
      summary: "Split " + document.fileName + " into " + countNoun(parts.length, "document"),
      before: { pipelineStatus: processing.pipelineStatus },
      after: {
        pipelineStatus: "SPLIT_DONE",
        parts: parts.map((part, index) => ({ documentId: partIds[index], pages: formatPageRange(part.range) })),
      },
    });
    return partIds;
  });
}
