import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { writeSigningEvent } from "./write-signing-event";

// Records a failed completion run so the expiry job can retry it. The message is kept for staff, never shown publicly.
export async function markCompletionFailed(ctx: Ctx, envelopeId: string, claimId: string, error: unknown): Promise<void> {
  const db = getScopedDb(ctx);
  const message = error instanceof Error ? error.message : "Unknown error";
  await db.$transaction(async (tx) => {
    await tx.esigningEnvelope.updateMany({
      where: { id: envelopeId, workspaceId: ctx.workspaceId, pdfGenerationClaimId: claimId },
      data: { pdfGenerationStatus: "FAILED", pdfGenerationClaimId: null, pdfGenerationError: message.slice(0, 500) },
    });
    await writeSigningEvent(tx, ctx, {
      envelopeId,
      recipientId: null,
      action: "PDF_GENERATION_FAILED",
      ip: null,
      userAgent: null,
      metadata: { message: message.slice(0, 500) },
    });
  });
}
