import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AI_PROVIDER_LABEL } from "./extraction-constants";

// Keeps the failure as history. The message is written for people; the model's raw reply is never stored.
export async function recordFailedExtraction(ctx: Ctx, documentId: string, message: string, model: string): Promise<void> {
  await getScopedDb(ctx).$transaction(async (tx) => {
    await tx.documentExtraction.create({
      data: {
        workspaceId: ctx.workspaceId,
        documentId,
        provider: AI_PROVIDER_LABEL,
        model,
        status: "FAILED",
        error: message,
        completedAt: new Date(),
      },
    });
    await tx.document.update({
      where: { id: documentId },
      data: { extractionStatus: "FAILED", extractionError: message },
    });
  });
}
