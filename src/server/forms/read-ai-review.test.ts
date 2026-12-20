import { describe, expect, it } from "vitest";
import { readAiReview } from "./read-ai-review";

const full = {
  aiReview: {
    status: "completed",
    reviewRequired: true,
    severity: "high",
    summary: "Kopi Lane has no bank statement attached.",
    tags: ["missing-file", "follow-up"],
    sections: [
      { title: "Issues found", type: "bullet_list", items: ["No statement", "  "] },
      { title: "Figures", type: "key_value", entries: [{ label: "Total", value: "1,200" }, { label: "", value: "x" }] },
      { title: "Notes", type: "text", content: "Looks fine apart from the statement." },
      { title: "Recommended actions", type: "text", content: "Hidden by Oakcloud." },
      { title: "Odd", type: "chart", content: "not a known type" },
    ],
    model: "made-up-model",
    warningSignature: "sig-1",
    resolvedWarningSignature: null,
    resolvedAt: null,
    resolvedReason: null,
    processedAt: "2026-12-01T01:00:00.000Z",
    attachmentCount: 2.7,
    unsupportedAttachmentNames: ["a.heic"],
    omittedAttachmentNames: [],
    error: null,
  },
};

describe("readAiReview", () => {
  it("reads a full made-up review with the limits applied", () => {
    const review = readAiReview(full);
    expect(review?.status).toBe("completed");
    expect(review?.severity).toBe("high");
    expect(review?.reviewRequired).toBe(true);
    expect(review?.tags).toEqual(["missing-file", "follow-up"]);
    expect(review?.attachmentCount).toBe(2);
    expect(review?.warningSignature).toBe("sig-1");
    expect(review?.unsupportedAttachmentNames).toEqual(["a.heic"]);
  });

  it("keeps only sections of a known type that have content, and drops recommended actions", () => {
    const sections = readAiReview(full)?.sections ?? [];
    expect(sections.map((section) => section.title)).toEqual(["Issues found", "Figures", "Notes"]);
    expect(sections[0]).toMatchObject({ type: "bullet_list", items: ["No statement"] });
    expect(sections[1]).toMatchObject({ type: "key_value", entries: [{ label: "Total", value: "1,200" }] });
  });

  it("reads the legacy shape as no review", () => {
    expect(readAiReview({ aiReview: { status: "completed", riskLevel: "high", warnings: ["x"] } })).toBeNull();
  });

  it("returns null when the status is missing or unknown", () => {
    expect(readAiReview({ aiReview: { reviewRequired: true } })).toBeNull();
    expect(readAiReview({ aiReview: { status: "done", reviewRequired: true } })).toBeNull();
  });

  it("drops junk sections without throwing", () => {
    const review = readAiReview({ aiReview: { status: "completed", sections: [null, 4, "x", { title: "", type: "text", content: "x" }] } });
    expect(review?.sections).toEqual([]);
  });

  it("caps tags at twelve", () => {
    const tags = Array.from({ length: 13 }, (_, index) => `tag-${index}`);
    expect(readAiReview({ aiReview: { status: "completed", tags } })?.tags).toHaveLength(12);
  });

  it("returns null for non-object metadata and arrays", () => {
    expect(readAiReview(null)).toBeNull();
    expect(readAiReview("text")).toBeNull();
    expect(readAiReview([full])).toBeNull();
    expect(readAiReview({ aiReview: [] })).toBeNull();
  });

  it("passes identifier-shaped text through unchanged (masking is the caller's job)", () => {
    const review = readAiReview({ aiReview: { status: "completed", summary: "Matches S1234567A" } });
    expect(review?.summary).toBe("Matches S1234567A");
  });
});
