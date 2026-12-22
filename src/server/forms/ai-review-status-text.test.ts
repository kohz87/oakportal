import { describe, expect, it } from "vitest";
import type { AiReview } from "./read-ai-review";
import { aiReviewStatusText } from "./ai-review-status-text";

const BASE_REVIEW: AiReview = {
  status: "completed",
  reviewRequired: false,
  severity: null,
  summary: null,
  tags: [],
  sections: [],
  model: null,
  runKey: null,
  warningSignature: null,
  resolvedWarningSignature: null,
  resolvedAt: null,
  resolvedReason: null,
  processedAt: null,
  attachmentCount: 0,
  unsupportedAttachmentNames: [],
  omittedAttachmentNames: [],
  error: null,
};

describe("aiReviewStatusText", () => {
  it("says needs a look when the response is flagged, whatever the review says", () => {
    expect(aiReviewStatusText(({ ...BASE_REVIEW, reviewRequired: true }), true)).toEqual({ text: "Needs a look", tone: "amber" });
    expect(aiReviewStatusText(null, true)).toEqual({ text: "Needs a look", tone: "amber" });
  });

  it("says warning resolved for a completed review that needed a look and is no longer flagged", () => {
    expect(aiReviewStatusText(({ ...BASE_REVIEW, reviewRequired: true }), false)).toEqual({ text: "Warning resolved", tone: "green" });
  });

  it("says no warnings for a completed review that did not need a look", () => {
    expect(aiReviewStatusText(BASE_REVIEW, false)).toEqual({ text: "No warnings", tone: "grey" });
  });

  it("says not finished for queued and processing reviews", () => {
    expect(aiReviewStatusText(({ ...BASE_REVIEW, status: "queued" }), false).text).toBe("Not finished in the old system");
    expect(aiReviewStatusText(({ ...BASE_REVIEW, status: "processing" }), false).text).toBe("Not finished in the old system");
  });

  it("says did not finish for a failed review", () => {
    expect(aiReviewStatusText(({ ...BASE_REVIEW, status: "failed" }), false)).toEqual({ text: "Did not finish in the old system", tone: "grey" });
  });

  it("says no review when there is none and nothing is flagged", () => {
    expect(aiReviewStatusText(null, false)).toEqual({ text: "No review", tone: "grey" });
  });
});
