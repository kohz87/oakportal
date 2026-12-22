import { Prisma, type DocumentPageSize } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { getScopedDb } from "@/lib/db/scoped";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { discardReplacedDocx } from "./discard-replaced-docx";
import { writeIdNumberAudit } from "./id-numbers/write-id-number-audit";
import { storedSignAnchors } from "./stored-sign-anchors";
import { keepDocumentVersion } from "./versions/keep-document-version";
import { startDocumentChange } from "./versions/start-document-change";
import type { TemplateData } from "@/lib/templates/template-data-types";

export interface RenderedItemWrite {
  batchId: string;
  itemId: string;
  documentId: string;
  title: string;
  // Copied onto the document, so a later change to the template never reaches it.
  template: { name: string; pageSize: DocumentPageSize };
  html: string;
  data: TemplateData;
  pdfFileId: string;
  // Where its signature blocks stand in that PDF.
  signAnchors: readonly SignAnchor[];
  missing: string[];
  contentJson: unknown;
  // The ID numbers printed in full in this document, when any (field names and how many, never the values).
  idAudit?: { fields: string[]; count: number } | null;
  // An automation step's claim: a step no longer held writes nothing.
  claim?: StepClaim;
}

// Saves the rendered HTML, the PDF file and the data used, keeps the version, and marks the item generated. One short transaction. The
// cached Word file is cleared too (it was built from the old text); its stored file is deleted after the commit.
export async function writeRenderedItem(ctx: Ctx, input: RenderedItemWrite): Promise<void> {
  const oldDocx = await getScopedDb(ctx).$transaction(async (tx) => {
    if (input.claim) await holdStepClaim(tx, input.claim);
    const before = await startDocumentChange(tx, ctx, input.documentId);
    const updated = await tx.generatedDocument.updateMany({
      where: { id: input.documentId, status: "DRAFT", deletedAt: null },
      data: {
        content: input.html,
        placeholderData: input.data as Prisma.InputJsonValue,
        pdfFileId: input.pdfFileId,
        signAnchors: storedSignAnchors(input.pdfFileId, input.signAnchors),
        docxFileId: null,
        pageSize: input.template.pageSize,
        templateNameNote: input.template.name,
        revision: { increment: 1 },
        ...(input.contentJson === null || input.contentJson === undefined
          ? {}
          : { contentJson: input.contentJson as Prisma.InputJsonValue }),
      },
    });
    if (updated.count !== 1) throw new ConflictError("This document was finalised or changed while it was being generated.");
    await tx.documentGenerationBatchItem.updateMany({
      where: { id: input.itemId, batchId: input.batchId },
      data: {
        status: "GENERATED",
        validationDiagnostics: { missing: input.missing },
        lastError: Prisma.DbNull,
        generationClaimedAt: null,
      },
    });
    // The batch's first run is recorded when it starts; a document generated again records its own.
    if (input.idAudit) await writeIdNumberAudit(tx, ctx, { batchId: input.batchId, ...input.idAudit, regenerated: before.revision > 0 });
    await keepDocumentVersion(tx, ctx, { documentId: input.documentId, reason: before.revision > 0 ? "remade" : "made" });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_GENERATED",
      resource: "generation",
      resourceId: input.documentId,
      summary: "Generated " + input.title,
    });
    return before.docxFileId;
  });
  // The old PDF stays: the version it replaced names it.
  await discardReplacedDocx(ctx, oldDocx);
}

