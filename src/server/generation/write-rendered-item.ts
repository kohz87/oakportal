import { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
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

// Saves the rendered HTML, the PDF file and the data used, and marks the item generated. One short transaction.
export async function writeRenderedItem(ctx: Ctx, input: RenderedItemWrite): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.generatedDocument.update({
      where: { id: input.documentId },
      data: {
        content: input.html,
        placeholderData: input.data as Prisma.InputJsonValue,
        pdfFileId: input.pdfFileId,
        revision: { increment: 1 },
        ...(input.contentJson === null || input.contentJson === undefined
          ? {}
          : { contentJson: input.contentJson as Prisma.InputJsonValue }),
      },
    });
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
  });
}

