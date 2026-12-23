import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import { holdStepClaim, type StepClaim } from "@/server/automations/run/hold-step-claim";
import { writeIdNumberAudit } from "./id-numbers/write-id-number-audit";
import { keepDocumentVersion } from "./versions/keep-document-version";
import { startDocumentChange } from "./versions/start-document-change";

export interface RenderedWordItemWrite {
  batchId: string;
  itemId: string;
  documentId: string;
  title: string;
  // Kept as a note on the document. Its page size is in the Word file itself.
  templateName: string;
  values: Record<string, string>;
  docxFileId: string;
  // Null when the PDF could not be made (LibreOffice is not installed): the document is Word-only.
  pdfFileId: string | null;
  missing: string[];
  // Section fields Oakportal holds no record of, printed blank. Not missing: they never block finalising.
  blank: string[];
  // Of the file and all it was filled with, kept with the batch item for when it is sent for signing (seal-draft.ts).
  seal: DocumentSeal;
  contentJson: unknown;
  // The ID numbers printed in full in this document, when any (field names and how many, never the values).
  idAudit?: { fields: string[]; count: number } | null;
  // An automation step's claim: a step no longer held writes nothing.
  claim?: StepClaim;
}

// Saves a filled Word file as the document's file and marks the item generated. The text is blank on purpose (a Word document has no
// editable text here); contentJson keeps the Word record, which is how the document is known to be a Word document. The version is kept, and
// so are the files of the one it replaces. One short transaction.
export async function writeRenderedWordItem(ctx: Ctx, input: RenderedWordItemWrite): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    if (input.claim) await holdStepClaim(tx, input.claim);
    const before = await startDocumentChange(tx, ctx, input.documentId);
    const updated = await tx.generatedDocument.updateMany({
      where: { id: input.documentId, status: "DRAFT", deletedAt: null },
      data: {
        content: "",
        placeholderData: input.values as Prisma.InputJsonValue,
        pdfFileId: input.pdfFileId,
        signAnchors: Prisma.DbNull,
        docxFileId: input.docxFileId,
        templateNameNote: input.templateName,
        revision: { increment: 1 },
        contentJson: input.contentJson as Prisma.InputJsonValue,
      },
    });
    if (updated.count !== 1) throw new ConflictError("This document was finalised or changed while it was being generated.");
    await tx.documentGenerationBatchItem.updateMany({
      where: { id: input.itemId, batchId: input.batchId },
      data: {
        status: "GENERATED",
        validationDiagnostics: { missing: input.missing, blank: input.blank, seal: input.seal },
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
      summary: "Generated " + input.title + " from a Word template",
    });
  });
}
