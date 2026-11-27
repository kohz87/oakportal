import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { getScopedDb } from "@/lib/db/scoped";
import { discardReplacedDocx } from "./discard-replaced-docx";
import type { TemplateData } from "@/lib/templates/template-data-types";

export interface RenderedItemWrite {
  batchId: string;
  itemId: string;
  documentId: string;
  title: string;
  html: string;
  data: TemplateData;
  pdfFileId: string;
  missing: string[];
  contentJson: unknown;
}

// Saves the rendered HTML, the PDF file and the data used, and marks the item generated. One short transaction. The cached Word file
// is cleared too (it was built from the old text); its stored file is deleted after the commit.
export async function writeRenderedItem(ctx: Ctx, input: RenderedItemWrite): Promise<void> {
  const oldDocx = await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.generatedDocument.findFirst({ where: { id: input.documentId }, select: { docxFileId: true } });
    const updated = await tx.generatedDocument.updateMany({
      where: { id: input.documentId, status: "DRAFT", deletedAt: null },
      data: {
        content: input.html,
        placeholderData: input.data as Prisma.InputJsonValue,
        pdfFileId: input.pdfFileId,
        docxFileId: null,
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
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_GENERATED",
      resource: "generation",
      resourceId: input.documentId,
      summary: "Generated " + input.title,
    });
    return before?.docxFileId ?? null;
  });
  await discardReplacedDocx(ctx, oldDocx);
}

