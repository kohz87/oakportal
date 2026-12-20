// Preselected choices start a fresh page, and a posted required choice is never lost from the answers.
import { describe, expect, it } from "vitest";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import { answersFromFormData } from "@/server/forms/public/answers-from-form-data";
import { publicOption } from "../../../../tests/helpers/public-option";
import { defaultChoiceAnswers } from "@/server/forms/public/default-choice-answers";

function field(key: string, type: string, options: PublicFormField["options"] = [], extra: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: "id-" + key, key, type, label: key, helpText: null, placeholder: null, isRequired: false,
    hideLabel: false, isReadOnly: false, isIdNumber: false, condition: null, options, ...extra,
  };
}

describe("defaultChoiceAnswers", () => {
  it("preselects the first default of a dropdown and a single choice", () => {
    const answers = defaultChoiceAnswers([
      field("market", "DROPDOWN", [
        publicOption("MB", "Main board", { defaultSelected: true }),
        publicOption("CT", "Catalist"),
      ]),
      field("declare", "SINGLE_CHOICE", [publicOption("Yes", "I confirm the details are correct", { defaultSelected: true })]),
    ]);
    expect(answers).toEqual({ market: "MB", declare: "Yes" });
  });

  it("preselects a multiple choice's default and its required option", () => {
    const answers = defaultChoiceAnswers([
      field("matters", "MULTIPLE_CHOICE", [
        publicOption("adopt", "Adopt", { defaultSelected: true }),
        publicOption("req", "Required", { requiredSelected: true }),
        publicOption("other", "Other"),
      ]),
    ]);
    expect(answers).toEqual({ matters: ["adopt", "req"] });
  });

  it("leaves out a question with nothing preselected and a read-only question", () => {
    const answers = defaultChoiceAnswers([
      field("market", "DROPDOWN", [publicOption("CT", "Catalist")]),
      field("fixed", "DROPDOWN", [publicOption("MB", "Main board", { defaultSelected: true })], { isReadOnly: true }),
    ]);
    expect(answers).toEqual({});
  });
});

describe("answersFromFormData with a required choice", () => {
  const matters = field("matters", "MULTIPLE_CHOICE", [
    publicOption("Yes", "I agree", { requiredSelected: true }),
    publicOption("updates", "Send updates"),
  ]);

  it("adds the required choice when nothing is posted", () => {
    expect(answersFromFormData(new FormData(), [matters])).toEqual({ matters: ["Yes"] });
  });

  it("does not duplicate the required choice when it is posted", () => {
    const form = new FormData();
    form.append(answerInputName("matters"), "Yes");
    expect(answersFromFormData(form, [matters])).toEqual({ matters: ["Yes"] });
  });
});

describe("defaultChoiceAnswers inside a repeating section", () => {
  it("fills each entry up to the minimum and leaves the flat loop out", () => {
    const f = (key: string, over: Record<string, unknown> = {}) => ({ key, type: "SHORT_TEXT", inputType: null, options: [], validation: {}, isReadOnly: false, ...over }) as never;
    const fields = [
      f("dirs", { type: "PAGE_BREAK", inputType: "repeat_start", validation: { repeatMinItems: 2 } }),
      f("role", { type: "SINGLE_CHOICE", options: [{ value: "A", label: "A", defaultSelected: true }] }),
      f("dirs_end", { type: "PAGE_BREAK", inputType: "repeat_end" }),
    ];
    expect(defaultChoiceAnswers(fields)).toEqual({ role: ["A", "A"] });
  });
});
