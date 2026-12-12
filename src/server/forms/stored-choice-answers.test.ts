// A stored choice answers a posted choice however the stored value is spaced, and shows its wording to staff.
import { describe, expect, it } from "vitest";
import type { AnswerField } from "@/server/forms/answer-types";
import { isAnswerRequired } from "@/server/forms/is-answer-required";
import { responseAnswerText } from "@/server/forms/response-answer-text";
import { validateFieldAnswer } from "@/server/forms/validate-field-answer";

function answerField(type: string, choices: string[], extra: Partial<AnswerField> = {}): AnswerField {
  return { key: "market", type: type as AnswerField["type"], label: "Market", isRequired: true, choices, mapTo: null, isIdNumber: false, condition: null, ...extra };
}

describe("validateFieldAnswer with stored choices", () => {
  it("returns the stored value with its spaces for a dropdown", () => {
    expect(validateFieldAnswer(answerField("DROPDOWN", [" MB "]), "MB")).toEqual({ value: " MB ", error: null });
  });

  it("refuses an answer that is not one of the choices", () => {
    expect(validateFieldAnswer(answerField("DROPDOWN", ["MB", "CT"]), "XX")).toEqual({
      value: null,
      error: "Choose one of the options.",
    });
  });

  it("returns the stored values for a multiple choice", () => {
    const field = answerField("MULTIPLE_CHOICE", [" adopt ", "dividend"]);
    expect(validateFieldAnswer(field, ["adopt", "dividend"])).toEqual({ value: [" adopt ", "dividend"], error: null });
  });
});

describe("responseAnswerText with imported choices", () => {
  const declaration = { choices: [{ value: "Yes", label: "I declare the details are true" }], byKey: {} };

  it("shows the label of a single choice", () => {
    expect(responseAnswerText("Yes", "SINGLE_CHOICE", declaration)).toBe("I declare the details are true");
  });

  it("shows the label of each choice in a list answer", () => {
    expect(responseAnswerText(["Yes"], "MULTIPLE_CHOICE", declaration)).toBe("I declare the details are true");
  });
});

describe("isAnswerRequired for a choice question", () => {
  it("is not required when the question has no choices", () => {
    expect(isAnswerRequired({ isRequired: true, isReadOnly: false, type: "DROPDOWN", options: [] })).toBe(false);
  });

  it("is required when the question has one choice", () => {
    expect(isAnswerRequired({ isRequired: true, isReadOnly: false, type: "DROPDOWN", options: [{ label: "Main board", value: "MB" }] })).toBe(true);
  });
});
