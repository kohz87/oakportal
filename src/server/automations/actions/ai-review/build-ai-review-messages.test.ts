import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { buildAiReviewMessages } from "./build-ai-review-messages";

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ".split("");
const nricArb = fc.tuple(fc.constantFrom("S", "T", "F", "G"), fc.integer({ min: 1000000, max: 9999999 }), fc.constantFrom(...LETTERS)).map(([p, d, s]) => p + d + s);

const base = {
  formTitle: "ZZ UX TEST form",
  formDescription: null,
  submissionId: "sub_ZZ_1",
  submittedAt: "2026-12-21T00:00:00.000Z",
  respondentEmail: "zz.ux.test@example.invalid",
  answers: [],
  unsupportedAttachmentNames: [],
};

describe("buildAiReviewMessages", () => {
  it("sends a system message and a user message, in Oakcloud's shape", () => {
    const messages = buildAiReviewMessages({ ...base, respondentName: "ZZ UX TEST", customContext: "" });
    expect(messages.map((message) => message.role)).toEqual(["system", "user"]);
    expect(messages[0]!.content).toContain("Respond with valid JSON only.");
    expect(messages[1]!.content).toContain("Output JSON schema:");
    expect(messages[1]!.content).toContain("Custom review instructions:");
  });

  it("never carries an ID number from the name, the instructions or a file name (property)", () => {
    fc.assert(
      fc.property(nricArb, nricArb, (inName, inContext, ) => {
        const messages = buildAiReviewMessages({
          ...base,
          respondentName: "Contact " + inName,
          customContext: "Check " + inContext + " against the file",
          unsupportedAttachmentNames: ["scan " + inName + ".pdf"],
          answers: [{ key: "k", label: "Note", type: "LONG_TEXT", required: false, value: "ZZ note " + inContext }],
        });
        const user = messages[1]!.content;
        expect(user).not.toContain(inName);
        expect(user).not.toContain(inContext);
      }),
    );
  });
});
