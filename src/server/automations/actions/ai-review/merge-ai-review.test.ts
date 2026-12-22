import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { readAiReview } from "@/server/forms/read-ai-review";
import { aiWarningSignature } from "./warning-signature";
import { mergeAiReview, type AiReviewWrite } from "./merge-ai-review";
import type { ParsedAiReview } from "./parse-ai-review-reply";

const reviewArb: fc.Arbitrary<ParsedAiReview> = fc
  .record({
    reviewRequired: fc.boolean(),
    severity: fc.constantFrom<"low" | "medium" | "high" | null>("low", "medium", "high", null),
    summary: fc.option(fc.stringMatching(/^[a-z]{1,40}$/), { nil: null }),
    tags: fc.array(fc.stringMatching(/^[a-z]{1,12}$/), { maxLength: 4 }),
  })
  .map((r) => ({ ...r, sections: [{ title: "Notes", type: "text" as const, content: "ZZ note" }] }));

const signatureArb = fc.stringMatching(/^[0-9a-f]{64}$/);

// A stored review as it might be on a response: either none, or one completed or failed, with or without resolution fields.
const storedArb: fc.Arbitrary<Record<string, unknown>> = fc.oneof(
  fc.constant({}),
  fc.record({
    status: fc.constantFrom("completed", "failed", "queued"),
    runKey: fc.constantFrom("ZZ_OTHER_KEY", "ZZ_RUN_KEY"),
    reviewRequired: fc.boolean(),
    warningSignature: fc.option(signatureArb, { nil: null }),
    resolvedWarningSignature: fc.option(signatureArb, { nil: null }),
    resolvedAt: fc.option(fc.constant("2026-12-21T00:00:00.000Z"), { nil: undefined }),
    resolvedByUserId: fc.option(fc.constant("user_ZZ"), { nil: undefined }),
    resolvedReason: fc.option(fc.constant("ZZ reason"), { nil: undefined }),
  }).map((stored) => Object.fromEntries(Object.entries(stored).filter(([, value]) => value !== undefined))),
);

const writeArb: fc.Arbitrary<AiReviewWrite> = fc.record({
  runKey: fc.constant("ZZ_RUN_KEY"),
  model: fc.constant("ZZ-model"),
  processedAt: fc.constant("2026-12-21T01:00:00.000Z"),
  unsupportedAttachmentNames: fc.constant([]),
  outcome: fc.oneof(
    reviewArb.map((review) => ({ status: "completed" as const, review })),
    fc.constant({ status: "failed" as const, error: "ZZ failed" }),
  ),
});

describe("mergeAiReview: the list column and the stored review agree (property)", () => {
  it("hasUnresolvedAiWarning equals Oakcloud's rule for any stored state and any new review", () => {
    fc.assert(
      fc.property(storedArb, writeArb, (stored, write) => {
        const merged = mergeAiReview(stored, write);
        const resolvedKept = typeof stored.resolvedWarningSignature === "string" ? stored.resolvedWarningSignature : null;
        let expected = false;
        // A completed review is not replaced by a failed one, nor by a second one of the same run: the stored finding, and so the column, stay.
        const kept = stored.status === "completed" && (write.outcome.status === "failed" || stored.runKey === write.runKey);
        if (kept) {
          expected = stored.reviewRequired === true && (typeof stored.warningSignature !== "string" || stored.warningSignature !== resolvedKept);
        } else if (write.outcome.status === "completed" && write.outcome.review.reviewRequired) {
          const signature = aiWarningSignature(write.outcome.review);
          expected = signature === null ? true : resolvedKept !== signature;
        }
        expect(merged.hasUnresolvedAiWarning).toBe(expected);
        expect(merged.aiReviewStatus).toBe(kept ? "completed" : write.outcome.status);
      }),
    );
  });

  it("what is stored reads back with the same severity, summary, tags and status", () => {
    fc.assert(
      fc.property(writeArb, (write) => {
        const merged = mergeAiReview({}, write);
        const read = readAiReview({ aiReview: merged.aiReview });
        expect(read).not.toBeNull();
        expect(read!.status).toBe(write.outcome.status);
        if (write.outcome.status === "completed") {
          expect(read!.reviewRequired).toBe(write.outcome.review.reviewRequired);
          expect(read!.severity).toBe(write.outcome.review.severity);
          expect(read!.summary).toBe(write.outcome.review.summary);
          expect(read!.tags).toEqual(write.outcome.review.tags);
        }
      }),
    );
  });

  it("re-running the same finding after a resolve stays resolved", () => {
    const review: ParsedAiReview = { reviewRequired: true, severity: "high", summary: "ZZ same finding", tags: ["zz"], sections: [] };
    const first = mergeAiReview({}, { runKey: "run_1", model: "m", processedAt: "2026-12-21T01:00:00.000Z", unsupportedAttachmentNames: [], outcome: { status: "completed", review } });
    expect(first.hasUnresolvedAiWarning).toBe(true);
    // Staff resolve it: the stored signature becomes the resolved signature (as resolveAiWarning writes it).
    const storedAfterResolve = { ...first.aiReview, resolvedWarningSignature: first.aiReview.warningSignature, resolvedAt: "2026-12-21T02:00:00.000Z", resolvedReason: "ZZ checked" };
    const again = mergeAiReview(storedAfterResolve, { runKey: "run_2", model: "m", processedAt: "2026-12-21T03:00:00.000Z", unsupportedAttachmentNames: [], outcome: { status: "completed", review } });
    expect(again.hasUnresolvedAiWarning).toBe(false);
    expect(again.aiReview.resolvedReason).toBe("ZZ checked");
    expect(again.aiReview.runKey).toBe("run_2");
  });

  it("a second completed review of the same run does not replace the first", () => {
    const review: ParsedAiReview = { reviewRequired: true, severity: "high", summary: "ZZ first finding", tags: ["zz"], sections: [] };
    const write = { runKey: "run_1", model: "m", processedAt: "2026-12-21T01:00:00.000Z", unsupportedAttachmentNames: [] };
    const first = mergeAiReview({}, { ...write, outcome: { status: "completed", review } });
    const resolved = { ...first.aiReview, resolvedWarningSignature: first.aiReview.warningSignature };
    const second = mergeAiReview(resolved, { ...write, outcome: { status: "completed", review: { ...review, summary: "ZZ other words" } } });
    expect(second.keptStored).toBe(true);
    expect(second.aiReview.summary).toBe("ZZ first finding");
    expect(second.hasUnresolvedAiWarning).toBe(false);
  });

  it("a failed review from another run keeps the completed one and its warning", () => {
    const review: ParsedAiReview = { reviewRequired: true, severity: "high", summary: "ZZ same finding", tags: ["zz"], sections: [] };
    const first = mergeAiReview({}, { runKey: "run_1", model: "m", processedAt: "2026-12-21T01:00:00.000Z", unsupportedAttachmentNames: [], outcome: { status: "completed", review } });
    const failed = mergeAiReview(first.aiReview, { runKey: "run_2", model: "m", processedAt: "2026-12-21T03:00:00.000Z", unsupportedAttachmentNames: [], outcome: { status: "failed", error: "ZZ failed" } });
    expect(failed.hasUnresolvedAiWarning).toBe(true);
    expect(failed.aiReview.summary).toBe("ZZ same finding");
  });

  it("does not say any file was checked, as none is read", () => {
    const merged = mergeAiReview({}, { runKey: "run_1", model: "m", processedAt: "2026-12-21T01:00:00.000Z", unsupportedAttachmentNames: ["ZZ.pdf"], outcome: { status: "failed", error: "ZZ" } });
    expect(merged.aiReview.attachmentCount).toBe(0);
  });

  it("a different finding after a resolve is unresolved again", () => {
    const review: ParsedAiReview = { reviewRequired: true, severity: "high", summary: "ZZ same finding", tags: ["zz"], sections: [] };
    const changed: ParsedAiReview = { ...review, summary: "ZZ new finding" };
    const first = mergeAiReview({}, { runKey: "run_1", model: "m", processedAt: "2026-12-21T01:00:00.000Z", unsupportedAttachmentNames: [], outcome: { status: "completed", review } });
    const storedAfterResolve = { ...first.aiReview, resolvedWarningSignature: first.aiReview.warningSignature };
    const again = mergeAiReview(storedAfterResolve, { runKey: "run_2", model: "m", processedAt: "2026-12-21T03:00:00.000Z", unsupportedAttachmentNames: [], outcome: { status: "completed", review: changed } });
    expect(again.hasUnresolvedAiWarning).toBe(true);
  });
});
