import { describe, expect, it } from "vitest";
import type { AnswerField } from "./answer-types";
import { validateFieldAnswer } from "./validate-field-answer";

const field: AnswerField = { key: "q", type: "SHORT_TEXT", label: "Question", isRequired: true, choices: [], mapTo: null, isIdNumber: false, condition: null };

describe("validateFieldAnswer with a context", () => {
  it("asks for a required answer when no context is given, as before", () => {
    expect(validateFieldAnswer(field, "").error).not.toBeNull();
    expect(validateFieldAnswer(field, "", {}).error).not.toBeNull();
  });

  it("asks for nothing on a half-finished save", () => {
    expect(validateFieldAnswer(field, "", { partial: true })).toEqual({ value: null, error: null });
  });

  it("still keeps and checks an answer on a half-finished save", () => {
    expect(validateFieldAnswer(field, " Hello ", { partial: true })).toEqual({ value: "Hello", error: null });
  });

  it("gives the same result with the other answers, fields and today in the context", () => {
    const context = { answers: { other: "x" }, fields: [field], today: "2026-12-20" };
    expect(validateFieldAnswer(field, "Hello", context)).toEqual(validateFieldAnswer(field, "Hello"));
  });
});
