import { describe, expect, it } from "vitest";
import { whatThisWillDo } from "./what-this-will-do";

describe("whatThisWillDo", () => {
  it("names the form, the condition in words, the AI review step, and the no-client line", () => {
    const sentences = whatThisWillDo({
      trigger: "FORM_SUBMITTED",
      formTitle: "Incorporation form",
      conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "answer.entity_type", operator: "equals", value: "Sole proprietor" }] }] },
      questionLabels: { entity_type: "Entity type" },
      steps: [{ actionType: "AI_REVIEW", config: { customContext: "", includeAttachmentNames: true } }],
    });
    expect(sentences).toEqual([
      "When a response to “Incorporation form” is submitted.",
      "Only if Entity type is Sole proprietor.",
      "Then AI review reads the response and writes a review on it for staff to see.",
      "It never sends anything to the client.",
    ]);
  });

  it("says when the AI review uses the person's own instructions", () => {
    const sentences = whatThisWillDo({
      trigger: "FORM_SUBMITTED",
      formTitle: null,
      conditions: {},
      steps: [{ actionType: "AI_REVIEW", config: { customContext: "Check the director's NRIC", includeAttachmentNames: true } }],
    });
    expect(sentences[0]).toBe("When a response is submitted.");
    expect(sentences[1]).toContain("using your own instructions");
  });

  it("says plainly that nothing happens with no steps, and never leaves out the client line", () => {
    const sentences = whatThisWillDo({ trigger: "FORM_SUBMITTED", formTitle: "Intake", conditions: {}, steps: [] });
    expect(sentences).toEqual([
      "When a response to “Intake” is submitted.",
      "Nothing will happen yet. Add a step.",
      "It never sends anything to the client.",
    ]);
  });

  it("joins an or group with or, and says the conditions are only met by one group", () => {
    const sentences = whatThisWillDo({
      trigger: "FORM_SUBMITTED",
      formTitle: "Intake",
      conditions: {
        groups: [
          { logic: "or", rules: [{ fieldKey: "answer.a", operator: "is_empty" }, { fieldKey: "answer.b", operator: "not_empty" }] },
        ],
      },
      steps: [],
    });
    expect(sentences[1]).toBe("Only if a is empty or b is not empty.");
  });
});
