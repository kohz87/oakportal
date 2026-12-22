import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { parseAiReviewReply } from "./parse-ai-review-reply";

const reply = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({ reviewRequired: true, severity: "medium", summary: "ZZ UX TEST summary", tags: ["ZZ tag"], sections: [{ title: "Issues found", type: "bullet_list", items: ["ZZ item"] }], ...overrides });

describe("parseAiReviewReply: Oakcloud's limits", () => {
  it("reads a plain reply and a reply inside a code fence with words around it", () => {
    expect(parseAiReviewReply(reply()).summary).toBe("ZZ UX TEST summary");
    const fenced = parseAiReviewReply("Here you go:\n```json\n" + reply() + "\n```\nThanks.");
    expect(fenced.reviewRequired).toBe(true);
    expect(fenced.sections).toEqual([{ title: "Issues found", type: "bullet_list", items: ["ZZ item"] }]);
  });

  it("allows a summary of 4000 characters and refuses 4001", () => {
    expect(parseAiReviewReply(reply({ summary: "a".repeat(4000) })).summary).toHaveLength(4000);
    expect(() => parseAiReviewReply(reply({ summary: "a".repeat(4001) }))).toThrow(ValidationError);
  });

  it("allows 12 tags and refuses 13, and refuses a tag over 120 characters", () => {
    expect(parseAiReviewReply(reply({ tags: Array.from({ length: 12 }, (_, i) => "t" + i) })).tags).toHaveLength(12);
    expect(() => parseAiReviewReply(reply({ tags: Array.from({ length: 13 }, (_, i) => "t" + i) }))).toThrow(ValidationError);
    expect(() => parseAiReviewReply(reply({ tags: ["a".repeat(121)] }))).toThrow(ValidationError);
  });

  it("allows 8 sections and refuses 9", () => {
    const section = { title: "ZZ", type: "text", content: "ZZ text" };
    expect(parseAiReviewReply(reply({ sections: Array.from({ length: 8 }, () => section) })).sections).toHaveLength(8);
    expect(() => parseAiReviewReply(reply({ sections: Array.from({ length: 9 }, () => section) }))).toThrow(ValidationError);
  });

  it("refuses an unknown severity, a missing reviewRequired and an unknown section type", () => {
    expect(() => parseAiReviewReply(reply({ severity: "critical" }))).toThrow(ValidationError);
    expect(() => parseAiReviewReply(JSON.stringify({ summary: "x" }))).toThrow(ValidationError);
    expect(() => parseAiReviewReply(reply({ sections: [{ title: "ZZ", type: "table", content: "x" }] }))).toThrow(ValidationError);
  });

  it("refuses text with no JSON object in it", () => {
    expect(() => parseAiReviewReply("I cannot help with that.")).toThrow(ValidationError);
    expect(() => parseAiReviewReply("{ not json }")).toThrow(ValidationError);
  });

  it("says how to get another reply, as the step is not tried again by itself", () => {
    expect(() => parseAiReviewReply("I cannot help with that.")).toThrow(new ValidationError("The AI reply could not be read. Retry the step to ask again."));
    expect(() => parseAiReviewReply(reply({ severity: "critical" }))).toThrow("The AI reply could not be read. Retry the step to ask again.");
  });

  it("drops the hidden Recommended actions section and empty sections", () => {
    const parsed = parseAiReviewReply(
      reply({
        sections: [
          { title: "Recommended actions", type: "bullet_list", items: ["ZZ do this"] },
          { title: "Empty text", type: "text", content: "   " },
          { title: "Keep me", type: "text", content: "ZZ kept" },
        ],
      }),
    );
    expect(parsed.sections).toEqual([{ title: "Keep me", type: "text", content: "ZZ kept" }]);
  });
});
