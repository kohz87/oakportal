import { readAiReview } from "@/server/forms/read-ai-review";
import { hasUnresolvedAiWarning } from "@/server/forms/has-unresolved-ai-warning";
import type { ParsedAiReview } from "./parse-ai-review-reply";
import { aiWarningSignature } from "./warning-signature";

export type AiReviewOutcome = { status: "completed"; review: ParsedAiReview } | { status: "failed"; error: string };

export interface AiReviewWrite {
  runKey: string;
  model: string;
  processedAt: string;
  unsupportedAttachmentNames: string[];
  outcome: AiReviewOutcome;
}

export interface MergedAiReview {
  aiReview: Record<string, unknown>;
  aiReviewStatus: "completed" | "failed";
  hasUnresolvedAiWarning: boolean;
  // True when the stored review is left as it is (see mergeAiReview). Nothing is to be written then.
  keptStored: boolean;
}

const RESOLUTION_KEYS = ["resolvedWarningSignature", "resolvedAt", "resolvedByUserId", "resolvedReason"] as const;

// Builds the new metadata.aiReview from the stored one and a finished review. The resolution fields are kept as stored, so a re-run that finds
// the same thing stays resolved. The list column comes from the one shared function, applied to the merged record as readAiReview reads it.
// Pure: no AI call and no database here.
export function mergeAiReview(stored: Record<string, unknown>, write: AiReviewWrite): MergedAiReview {
  // A completed review is kept against a failure (replacing it would clear a warning that no person resolved; the failure stays on the
  // step), and against a second completed review of the same run (two holders of one step: the first write is the one effect).
  if (stored.status === "completed" && (write.outcome.status === "failed" || stored.runKey === write.runKey)) {
    return { aiReview: stored, aiReviewStatus: "completed", hasUnresolvedAiWarning: hasUnresolvedAiWarning(readAiReview({ aiReview: stored })), keptStored: true };
  }
  const kept: Record<string, unknown> = {};
  for (const key of RESOLUTION_KEYS) if (key in stored) kept[key] = stored[key];
  const common = { model: write.model, runKey: write.runKey, processedAt: write.processedAt, attachmentCount: 0, unsupportedAttachmentNames: write.unsupportedAttachmentNames, omittedAttachmentNames: [] };
  const next: Record<string, unknown> =
    write.outcome.status === "completed"
      ? {
          ...common,
          status: "completed",
          reviewRequired: write.outcome.review.reviewRequired,
          severity: write.outcome.review.severity,
          summary: write.outcome.review.summary,
          tags: write.outcome.review.tags,
          sections: write.outcome.review.sections,
          warningSignature: aiWarningSignature(write.outcome.review),
          error: null,
          ...kept,
        }
      : { ...common, status: "failed", reviewRequired: false, severity: null, summary: null, tags: [], sections: [], warningSignature: null, error: write.outcome.error, ...kept };
  const unresolved = hasUnresolvedAiWarning(readAiReview({ aiReview: next }));
  return { aiReview: next, aiReviewStatus: write.outcome.status, hasUnresolvedAiWarning: unresolved, keptStored: false };
}
