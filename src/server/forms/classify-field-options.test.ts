// Each stored options shape gets a reason code. The live count and the builder both rely on these.
import { describe, expect, it } from "vitest";
import { classifyFieldOptions } from "@/server/forms/classify-field-options";

describe("classifyFieldOptions", () => {
  it("reads the imported shapes as ok", () => {
    expect(classifyFieldOptions({ type: "SINGLE_CHOICE", options: [{ label: "Main board", value: "MB" }] })).toBe("ok");
    expect(
      classifyFieldOptions({
        type: "MULTIPLE_CHOICE",
        options: [{ label: "Adopt the statements", value: "adopt", requiredSelected: true }],
      }),
    ).toBe("ok");
    expect(
      classifyFieldOptions({
        type: "PARAGRAPH",
        inputType: "info_faq",
        options: [{ label: "When is the meeting?", value: "q1", bodyHtml: "<p>Within six months.</p>" }],
      }),
    ).toBe("ok");
  });

  it("reports options on a text question as not used", () => {
    expect(classifyFieldOptions({ type: "SHORT_TEXT", options: [{ label: "Main board", value: "MB" }] })).toBe("options_not_used");
  });

  it("reports an empty choice list as no choices", () => {
    expect(classifyFieldOptions({ type: "DROPDOWN", options: [] })).toBe("no_choices");
    expect(classifyFieldOptions({ type: "MULTIPLE_CHOICE", options: [] })).toBe("no_choices");
  });

  it("reports an empty native list on a text question as none", () => {
    expect(classifyFieldOptions({ type: "SHORT_TEXT", options: { choices: [], mapTo: null, presetId: null } })).toBe("none");
  });

  it("reports options that cannot be read", () => {
    expect(classifyFieldOptions({ type: "DROPDOWN", options: "x" })).toBe("unreadable");
    expect(classifyFieldOptions({ type: "DROPDOWN", options: [{}] })).toBe("unreadable");
  });

  it("reports a list where only some entries can be read", () => {
    expect(classifyFieldOptions({ type: "DROPDOWN", options: ["A", {}] })).toBe("partly_unreadable");
  });

  it("reports two choices with the same value", () => {
    expect(
      classifyFieldOptions({
        type: "DROPDOWN",
        options: [
          { label: "Main board", value: "X" },
          { label: "Catalist", value: "X" },
        ],
      }),
    ).toBe("duplicate_value");
  });

  it("a choice with an Other box, nested choices, a rule or a tooltip is fine now that they are shown", () => {
    expect(
      classifyFieldOptions({ type: "DROPDOWN", options: [{ label: "Other", value: "other", allowTextInput: true, tooltipText: "Made up tip" }] }),
    ).toBe("ok");
  });

  it("reports a FAQ item without an answer", () => {
    expect(
      classifyFieldOptions({ type: "PARAGRAPH", inputType: "info_faq", options: [{ label: "When is the meeting?", value: "q1" }] }),
    ).toBe("faq_item_without_body");
  });
});
