import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError } from "@/lib/errors";
import { lockSubmissionMeta } from "@/server/forms/lock-submission-meta";
import { mergeAiReview, type AiReviewWrite } from "./merge-ai-review";

type LockTx = Parameters<typeof lockSubmissionMeta>[0];

// Which automation, run and owner a review was written for, kept on the audit entry.
export interface AiReviewOrigin {
  automationId: string;
  runId: string;
  ownerUserId: string | null;
}

// The write of a finished review, inside the caller's transaction and under the metadata row lock: metadata.aiReview,
// aiReviewStatus and the warning column (from the shared function). The resolution fields already stored are kept.
export async function writeAiReviewInTx(tx: ScopedTx, ctx: Ctx, submissionId: string, write: AiReviewWrite, origin: AiReviewOrigin): Promise<void> {
  const live = await tx.formSubmission.findFirst({ where: { id: submissionId, deletedAt: null }, select: { id: true } });
  if (!live) throw new NotFoundError("The response no longer exists.");
  const holder: { merged?: ReturnType<typeof mergeAiReview> } = {};
  const found = await lockSubmissionMeta(tx as unknown as LockTx, ctx.workspaceId, submissionId, (current) => {
    const asRecord = current.aiReview && typeof current.aiReview === "object" && !Array.isArray(current.aiReview) ? (current.aiReview as Record<string, unknown>) : {};
    holder.merged = mergeAiReview(asRecord, write);
    return holder.merged.keptStored ? {} : { aiReview: holder.merged.aiReview };
  });
  if (found === null || !holder.merged) throw new NotFoundError("The response no longer exists.");
  if (holder.merged.keptStored) return;
  await tx.formSubmission.updateMany({
    where: { id: submissionId },
    // A failed review never clears the warning column: an imported response can be flagged with no kept review to carry it.
    data: {
      aiReviewStatus: holder.merged.aiReviewStatus,
      ...(holder.merged.aiReviewStatus === "failed" ? {} : { hasUnresolvedAiWarning: holder.merged.hasUnresolvedAiWarning }),
    },
  });
  await writeAudit(tx, ctx, {
    action: "FORM_AI_REVIEW",
    resource: "forms",
    resourceId: submissionId,
    summary: write.outcome.status === "completed" ? "AI review written for a response" : "AI review failed for a response",
    after: { status: write.outcome.status, runKey: write.runKey, automationId: origin.automationId, runId: origin.runId, ownerUserId: origin.ownerUserId },
  });
}
