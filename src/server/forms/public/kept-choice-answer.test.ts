import { describe, expect, it } from "vitest";
import { publicOption } from "../../../../tests/helpers/public-option";
import type { PublicFormField } from "./public-form-view";
import { keptChoiceAnswer } from "./kept-choice-answer";

function field(type: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: "f", key: "k", type, label: "K", helpText: null, placeholder: null, isRequired: false, hideLabel: false, isReadOnly: false,
    isIdNumber: false, condition: null, options: [publicOption("a"), publicOption("b")], ...extra,
  };
}

describe("keptChoiceAnswer", () => {
  it("keeps a real pick with its Other text and nested picks, as posted", () => {
    const pick = { value: "a", detailText: "Made up", children: ["x"] };
    expect(keptChoiceAnswer(field("SINGLE_CHOICE"), pick)).toBe(pick);
  });

  it("drops picks that are not options and keeps the rest of a list", () => {
    expect(keptChoiceAnswer(field("MULTIPLE_CHOICE"), ["a", "nope", { value: "b", detailText: "t" }])).toEqual(["a", { value: "b", detailText: "t" }]);
  });

  it("keeps nothing for a pick that is not an option or an empty list", () => {
    expect(keptChoiceAnswer(field("SINGLE_CHOICE"), "nope")).toBeUndefined();
    expect(keptChoiceAnswer(field("MULTIPLE_CHOICE"), ["nope"])).toBeUndefined();
  });

  it("a dropdown that takes the person's own answer keeps what was typed", () => {
    const own = field("DROPDOWN", { choice: { layout: "list", inlineRight: false, minSelected: null, allowCustom: true } });
    expect(keptChoiceAnswer(own, "Made up town")).toBe("Made up town");
    expect(keptChoiceAnswer(field("DROPDOWN"), "Made up town")).toBeUndefined();
  });

  it("keeps nothing that is far too large to hold on a draft", () => {
    expect(keptChoiceAnswer(field("SINGLE_CHOICE"), { value: "a", detailText: "x".repeat(30_000) })).toBeUndefined();
  });
});
