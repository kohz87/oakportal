import { describe, expect, it } from "vitest";
import { answersFromFormData } from "./answers-from-form-data";
import { readRuleAnswers } from "./read-rule-answers";
import type { PublicFormField } from "./public-form-view";

function field(key: string, type: string, extra: Partial<PublicFormField> = {}): PublicFormField {
  return {
    id: "id-" + key,
    key,
    type,
    label: key,
    helpText: null,
    placeholder: null,
    isRequired: false,
    hideLabel: false,
    isReadOnly: false,
    isIdNumber: false,
    condition: null,
    options: [],
    ...extra,
  };
}

describe("answersFromFormData", () => {
  it("reads only the form's own questions, trimmed, under their prefixed names", () => {
    const form = new FormData();
    form.set("answer:full_name", "  Mei Ling Tan  ");
    form.append("answer:interests", "tax");
    form.append("answer:interests", "audit");
    form.set("answer:not_a_field", "ignored");
    form.set("draft", "token-that-is-not-an-answer");
    const fields = [field("full_name", "SHORT_TEXT"), field("interests", "MULTIPLE_CHOICE"), field("note", "PARAGRAPH")];
    expect(answersFromFormData(form, fields)).toEqual({ full_name: "Mei Ling Tan", interests: ["tax", "audit"] });
  });

  it("caps long answers and leaves file questions to the file handling", () => {
    const form = new FormData();
    form.set("answer:essay", "x".repeat(6000));
    form.set("answer:passport", "not-a-file");
    const answers = answersFromFormData(form, [field("essay", "LONG_TEXT"), field("passport", "FILE_UPLOAD")]);
    expect(String(answers.essay)).toHaveLength(5000);
    expect("passport" in answers).toBe(false);
  });

  it("reads a locked box with outer spaces the way the browser does, trimmed", () => {
    const f = field("sw", "MULTIPLE_CHOICE", { options: [{ value: " MB ", label: "MB", requiredSelected: true } as PublicFormField["options"][number]] });
    expect(answersFromFormData(new FormData(), [f]).sw).toEqual(["MB"]);
    expect(readRuleAnswers([{ name: "answer:sw", type: "checkbox", value: " MB ", checked: true }], [f], new Set()).sw).toEqual(["MB"]);
  });
});
