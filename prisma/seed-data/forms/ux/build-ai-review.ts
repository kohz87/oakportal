// The AI review stamp for a demo response, in Oakcloud's metadata shape, with the matching table columns.
import type { UxAiKind } from "./ux-form-types";

const WARNING_SIGNATURE = "made-up-signature-1";

export function buildAiReview(kind: UxAiKind): { metadata: Record<string, unknown>; aiReviewStatus: string; hasUnresolvedAiWarning: boolean } {
  const reviewRequired = kind !== "clear";
  const review: Record<string, unknown> = {
    status: "completed",
    reviewRequired,
    severity: reviewRequired ? "medium" : "low",
    summary: reviewRequired ? "Made-up summary: one item needs a look." : "Made-up summary: nothing needs a look.",
    tags: reviewRequired ? ["made-up", "check-name"] : ["made-up"],
    sections: [
      { title: "Items to check", type: "bullet_list", content: null, items: ["Made-up item one", "Made-up item two"], entries: [] },
      { title: "Key facts", type: "key_value", content: null, items: [], entries: [{ label: "Made-up fact", value: "Made-up value" }] },
    ],
    model: "made-up-model",
    warningSignature: kind === "clear" ? null : WARNING_SIGNATURE,
    resolvedAt: kind === "resolved" ? "2026-12-10T10:00:00.000Z" : null,
    processedAt: "2026-12-09T09:00:00.000Z",
    attachmentCount: 0,
    emailNotificationPending: false,
  };
  if (kind === "resolved") review.resolvedWarningSignature = WARNING_SIGNATURE;
  return {
    metadata: { aiReview: review },
    aiReviewStatus: "completed",
    hasUnresolvedAiWarning: kind === "warning",
  };
}
